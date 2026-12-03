
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

import re

from app import db
from app.models.user import User
from app.models.follow import Follow
from app.models.post import Post


explore_bp = Blueprint("explore", __name__)


# SEARCH USERS BY USERNAME
@explore_bp.route("/search/users", methods=["GET"])
@jwt_required(optional=True)
def search_users():

    # Get search query
    search_query = request.args.get("q", "").strip()

    if len(search_query) > 50:
        return jsonify({
            "status": "error",
            "message": "Search query is too long"
        }), 400

    # Get pagination parameters
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    page = max(1, page)
    per_page = max(1, min(per_page, 50))

    # Return an empty result when no search query is provided
    if not search_query:
        return jsonify({
            "status": "success",
            "users": [],
            "page": page,
            "per_page": per_page,
            "total": 0,
            "has_more": False
        }), 200

    # Escape SQL LIKE wildcard characters
    escaped_query = (
        search_query
        .replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )

    # Search usernames without case sensitivity
    users_query = User.query.filter(
        User.username.ilike(
            f"%{escaped_query}%",
            escape="\\"
        )
    )

    # Get total matching users
    total = users_query.count()

    # Fetch paginated users
    users = (
        users_query
        .order_by(User.username.asc(), User.id.asc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    users_list = []

    for user in users:

        users_list.append({
            "id": user.id,
            "username": user.username,
            "created_at": (
                user.created_at.isoformat()
                if user.created_at else None
            )
        })

    return jsonify({
        "status": "success",
        "users": users_list,
        "page": page,
        "per_page": per_page,
        "total": total,
        "has_more": page * per_page < total
    }), 200

# SUGGEST USERS TO FOLLOW
@explore_bp.route("/explore/suggested-users", methods=["GET"])
@jwt_required()
def suggested_users():

    current_user_id = int(get_jwt_identity())

    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 10, type=int)

    page = max(1, page)
    per_page = max(1, min(per_page, 50))

    # Find users already followed by the current user
    followed_users = db.session.query(
        Follow.followed_id
    ).filter(
        Follow.follower_id == current_user_id
    )

    # Exclude current user and already-followed users
    users_query = User.query.filter(
        User.id != current_user_id,
        ~User.id.in_(followed_users)
    )

    total = users_query.count()

    users = (
        users_query
        .order_by(User.id.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    users_list = [
        {
            "id": user.id,
            "username": user.username,
            "created_at": (
                user.created_at.isoformat()
                if user.created_at else None
            )
        }
        for user in users
    ]

    return jsonify({
        "status": "success",
        "users": users_list,
        "page": page,
        "per_page": per_page,
        "total": total,
        "has_more": page * per_page < total
    }), 200
    
    # GET TRENDING HASHTAGS
@explore_bp.route("/explore/trending-hashtags", methods=["GET"])
def trending_hashtags():

    limit = request.args.get("limit", 10, type=int)
    limit = max(1, min(limit, 20))

    # Fetch all posts
    posts = Post.query.with_entities(Post.content).all()

    hashtag_counts = {}

    # Extract hashtags from every post
    for post in posts:
        hashtags = re.findall(
            r"(?<!\w)#[a-zA-Z0-9_]+",
            post.content
        )

        # Count each hashtag only once per post
        unique_hashtags = set(tag.casefold() for tag in hashtags)

        for hashtag in unique_hashtags:
            hashtag_counts[hashtag] = (
                hashtag_counts.get(hashtag, 0) + 1
            )

    # Sort hashtags by popularity
    trending = sorted(
        hashtag_counts.items(),
        key=lambda item: (-item[1], item[0])
    )[:limit]

    return jsonify({
        "status": "success",
        "hashtags": [
            {
                "hashtag": hashtag,
                "post_count": count
            }
            for hashtag, count in trending
        ]
    }), 200