from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from sqlalchemy.exc import IntegrityError

from app import db
from app.models.follow import Follow
from app.models.user import User
from app.models.notification import Notification


follows_bp = Blueprint("follows", __name__)


# FOLLOW A USER
@follows_bp.route("/users/<int:user_id>/follow", methods=["POST"])
@jwt_required()
def follow_user(user_id):

    # Get the logged-in user's ID
    follower_id = int(get_jwt_identity())

    # Check whether the logged-in user exists
    follower = db.session.get(User, follower_id)

    if not follower:
        return jsonify({
            "status": "error",
            "message": "Authenticated user not found"
        }), 404

    # Check whether the target user exists
    followed_user = db.session.get(User, user_id)

    if not followed_user:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    # Prevent self-following
    if follower_id == user_id:
        return jsonify({
            "status": "error",
            "message": "You cannot follow yourself"
        }), 400

    # Check whether the user already follows this person
    existing_follow = Follow.query.filter_by(
        follower_id=follower_id,
        followed_id=user_id
    ).first()

    if existing_follow:
        return jsonify({
            "status": "success",
            "message": "You are already following this user"
        }), 200

    # Create a new follow relationship
    new_follow = Follow(
        follower_id=follower_id,
        followed_id=user_id
    )

    try:
        # Save the follow relationship
        db.session.add(new_follow)

        # Create a notification for the followed user
        new_notification = Notification(
            recipient_id=user_id,
            actor_id=follower_id,
            notification_type="follow"
        )

        db.session.add(new_notification)

        # Save both changes together
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "User followed successfully!"
        }), 201

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "status": "success",
            "message": "You are already following this user"
        }), 200


# UNFOLLOW A USER
@follows_bp.route("/users/<int:user_id>/follow", methods=["DELETE"])
@jwt_required()
def unfollow_user(user_id):

    # Get the logged-in user's ID
    follower_id = int(get_jwt_identity())

    # Check whether the target user exists
    followed_user = db.session.get(User, user_id)

    if not followed_user:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    # Find the follow relationship
    existing_follow = Follow.query.filter_by(
        follower_id=follower_id,
        followed_id=user_id
    ).first()

    if not existing_follow:
        return jsonify({
            "status": "success",
            "message": "You are not following this user"
        }), 200

    try:
        db.session.delete(existing_follow)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "User unfollowed successfully!"
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to unfollow user"
        }), 500
        
        # GET FOLLOWERS AND FOLLOWING COUNTS
@follows_bp.route("/users/<int:user_id>/follow-stats", methods=["GET"])
@jwt_required(optional=True)
def get_follow_stats(user_id):

    # Check whether the user exists
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    # Count users following this user
    followers_count = Follow.query.filter_by(
        followed_id=user_id
    ).count()

    # Count users this user follows
    following_count = Follow.query.filter_by(
        follower_id=user_id
    ).count()

    # Check whether the logged-in user follows this profile
    current_user_id = get_jwt_identity()

    is_following = False

    if current_user_id is not None:
        is_following = Follow.query.filter_by(
            follower_id=int(current_user_id),
            followed_id=user_id
        ).first() is not None

    return jsonify({
        "status": "success",
        "user_id": user_id,
        "followers_count": followers_count,
        "following_count": following_count,
        "is_following": is_following
    }), 200
    
    # GET USERS WHO FOLLOW THIS USER
@follows_bp.route("/users/<int:user_id>/followers", methods=["GET"])
@jwt_required(optional=True)
def get_followers(user_id):

    # Check whether the user exists
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    # Get all users following this user
    followers = (
        db.session.query(User, Follow.created_at)
        .join(Follow, Follow.follower_id == User.id)
        .filter(Follow.followed_id == user_id)
        .order_by(Follow.created_at.desc())
        .all()
    )

    followers_list = []

    for follower, follow_date in followers:

        followers_list.append({
            "id": follower.id,
            "username": follower.username,
            "followed_at": (
                follow_date.isoformat()
                if follow_date else None
            )
        })

    return jsonify({
        "status": "success",
        "user_id": user_id,
        "followers": followers_list
    }), 200


# GET USERS THIS USER FOLLOWS
@follows_bp.route("/users/<int:user_id>/following", methods=["GET"])
@jwt_required(optional=True)
def get_following(user_id):

    # Check whether the user exists
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    # Get all users this user follows
    following = (
        db.session.query(User, Follow.created_at)
        .join(Follow, Follow.followed_id == User.id)
        .filter(Follow.follower_id == user_id)
        .order_by(Follow.created_at.desc())
        .all()
    )

    following_list = []

    for followed_user, follow_date in following:

        following_list.append({
            "id": followed_user.id,
            "username": followed_user.username,
            "followed_at": (
                follow_date.isoformat()
                if follow_date else None
            )
        })

    return jsonify({
        "status": "success",
        "user_id": user_id,
        "following": following_list
    }), 200