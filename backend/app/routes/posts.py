
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models.post import Post
from app.models.user import User
from app.models.follow import Follow
from sqlalchemy import or_

posts_bp = Blueprint("posts", __name__)


# CREATE POST
@posts_bp.route("/posts", methods=["POST"])
@jwt_required()
def create_post():

    # Get the logged-in user's ID from JWT
    user_id = int(get_jwt_identity())

    # Get request data
    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "status": "error",
            "message": "Request body must contain JSON"
        }), 400

    content = data.get("content")

    if not isinstance(content, str) or not content.strip():
        return jsonify({
            "status": "error",
            "message": "Post content cannot be empty"
        }), 400

    # Create a new post
    new_post = Post(
        user_id=user_id,
        content=content.strip()
    )

    try:
        db.session.add(new_post)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Post created successfully!",
            "post": {
                "id": new_post.id,
                "user_id": new_post.user_id,
                "username": new_post.author.username,
                "content": new_post.content,
                "created_at": (
                    new_post.created_at.isoformat()
                    if new_post.created_at else None
                )
            }
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to create post"
        }), 500


# READ ALL POSTS
@posts_bp.route("/posts", methods=["GET"])
def get_posts():

    posts = Post.query.order_by(
        Post.created_at.desc()
    ).all()

    posts_list = []

    for post in posts:

        posts_list.append({
            "id": post.id,
            "user_id": post.user_id,
            "username": post.author.username,
            "content": post.content,
            "created_at": (
                post.created_at.isoformat()
                if post.created_at else None
            )
        })

    return jsonify({
        "status": "success",
        "posts": posts_list
    }), 200


# UPDATE POST
@posts_bp.route("/posts/<int:post_id>", methods=["PUT"])
@jwt_required()
def update_post(post_id):

    # Get the logged-in user's ID
    user_id = int(get_jwt_identity())

    # Find the post
    post = db.session.get(Post, post_id)

    if post is None:
        return jsonify({
            "status": "error",
            "message": "Post not found"
        }), 404

    # Check whether the logged-in user owns this post
    if post.user_id != user_id:
        return jsonify({
            "status": "error",
            "message": "You are not allowed to edit this post"
        }), 403

    # Get updated post content
    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "status": "error",
            "message": "Request body must contain JSON"
        }), 400

    content = data.get("content")

    if not isinstance(content, str) or not content.strip():
        return jsonify({
            "status": "error",
            "message": "Post content cannot be empty"
        }), 400

    try:
        # Update the post
        post.content = content.strip()

        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Post updated successfully!",
            "post": {
                "id": post.id,
                "user_id": post.user_id,
                "username": post.author.username,
                "content": post.content,
                "created_at": (
                    post.created_at.isoformat()
                    if post.created_at else None
                )
            }
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to update post"
        }), 500



# DELETE POST
@posts_bp.route("/posts/<int:post_id>", methods=["DELETE"])
@jwt_required()
def delete_post(post_id):

    # Get the logged-in user's ID
    user_id = int(get_jwt_identity())

    # Find the post
    post = db.session.get(Post, post_id)

    if post is None:
        return jsonify({
            "status": "error",
            "message": "Post not found"
        }), 404

    # Check whether the logged-in user owns this post
    if post.user_id != user_id:
        return jsonify({
            "status": "error",
            "message": "You are not allowed to delete this post"
        }), 403

    try:
        # Delete the post
        db.session.delete(post)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Post deleted successfully!"
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to delete post"
        }), 500


# GET POSTS BY USER
@posts_bp.route("/users/<int:user_id>/posts", methods=["GET"])
def get_user_posts(user_id):

    # Check whether the user exists
    user = db.session.get(User, user_id)

    if user is None:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    # Get posts belonging to this user
    posts = Post.query.filter_by(
        user_id=user_id
    ).order_by(Post.created_at.desc()).all()

    posts_list = []

    for post in posts:

        posts_list.append({
            "id": post.id,
            "user_id": post.user_id,
            "username": post.author.username,
            "content": post.content,
            "created_at": (
                post.created_at.isoformat()
                if post.created_at else None
            )
        })

    return jsonify({
        "status": "success",
        "user_id": user_id,
        "posts": posts_list
    }), 200

# GET PERSONALIZED HOME FEED
@posts_bp.route("/feed", methods=["GET"])
@jwt_required()
def get_personalized_feed():

    # Get logged-in user ID
    user_id = int(get_jwt_identity())

    # Get pagination parameters
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 10, type=int)

    # Validate pagination values
    page = max(1, page)
    per_page = max(1, min(per_page, 50))

    offset = (page - 1) * per_page

    # Find users followed by the logged-in user
    followed_user_ids = db.session.query(
        Follow.followed_id
    ).filter(
        Follow.follower_id == user_id
    )

    # Get own posts and posts from followed users
    posts = Post.query.filter(
        or_(
            Post.user_id == user_id,
            Post.user_id.in_(followed_user_ids)
        )
    ).order_by(
        Post.created_at.desc(),
        Post.id.desc()
    ).offset(offset).limit(per_page + 1).all()

    # Check whether another page exists
    has_more = len(posts) > per_page

    # Remove the extra post used for pagination
    posts = posts[:per_page]

    posts_list = []

    for post in posts:

        posts_list.append({
            "id": post.id,
            "user_id": post.user_id,
            "username": post.author.username,
            "content": post.content,
            "created_at": (
                post.created_at.isoformat()
                if post.created_at else None
            )
        })

    return jsonify({
        "status": "success",
        "page": page,
        "per_page": per_page,
        "has_more": has_more,
        "posts": posts_list
    }), 200


# SEARCH POSTS BY KEYWORD
@posts_bp.route("/search/posts", methods=["GET"])
def search_posts():

    search_query = request.args.get("q", "").strip()

    if len(search_query) > 200:
        return jsonify({
            "status": "error",
            "message": "Search query is too long"
        }), 400

    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)

    page = max(1, page)
    per_page = max(1, min(per_page, 50))

    if not search_query:
        return jsonify({
            "status": "success",
            "posts": [],
            "page": page,
            "per_page": per_page,
            "total": 0,
            "has_more": False
        }), 200

    escaped_query = (
        search_query
        .replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )

    posts_query = Post.query.filter(
        Post.content.ilike(f"%{escaped_query}%", escape="\\")
    )

    total = posts_query.count()

    posts = posts_query.order_by(
        Post.created_at.desc(),
        Post.id.desc()
    ).offset(
        (page - 1) * per_page
    ).limit(per_page).all()

    posts_list = []

    for post in posts:
        posts_list.append({
            "id": post.id,
            "user_id": post.user_id,
            "username": post.author.username,
            "content": post.content,
            "created_at": (
                post.created_at.isoformat()
                if post.created_at else None
            )
        })

    return jsonify({
        "status": "success",
        "posts": posts_list,
        "page": page,
        "per_page": per_page,
        "total": total,
        "has_more": page * per_page < total
    }), 200
