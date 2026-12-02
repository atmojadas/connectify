
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import IntegrityError

from app import db
from app.models.saved_post import SavedPost
from app.models.post import Post
from app.models.user import User


saved_posts_bp = Blueprint("saved_posts", __name__)


# SAVE A POST
@saved_posts_bp.route(
    "/posts/<int:post_id>/save",
    methods=["POST"]
)
@jwt_required()
def save_post(post_id):

    user_id = int(get_jwt_identity())

    # Check whether the post exists
    post = db.session.get(Post, post_id)

    if not post:
        return jsonify({
            "status": "error",
            "message": "Post not found"
        }), 404

    # Check whether the post is already saved
    existing_save = SavedPost.query.filter_by(
        user_id=user_id,
        post_id=post_id
    ).first()

    if existing_save:
        return jsonify({
            "status": "success",
            "message": "Post is already saved"
        }), 200

    # Create bookmark
    new_save = SavedPost(
        user_id=user_id,
        post_id=post_id
    )

    try:

        db.session.add(new_save)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Post saved successfully!"
        }), 201

    except IntegrityError:

        db.session.rollback()

        return jsonify({
            "status": "success",
            "message": "Post is already saved"
        }), 200


# UNSAVE A POST
@saved_posts_bp.route(
    "/posts/<int:post_id>/save",
    methods=["DELETE"]
)
@jwt_required()
def unsave_post(post_id):

    user_id = int(get_jwt_identity())

    saved_post = SavedPost.query.filter_by(
        user_id=user_id,
        post_id=post_id
    ).first()

    if not saved_post:
        return jsonify({
            "status": "success",
            "message": "Post is not in your saved list"
        }), 200

    try:

        db.session.delete(saved_post)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Post removed from saved posts"
        }), 200

    except Exception:

        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to remove saved post"
        }), 500


# CHECK WHETHER A POST IS SAVED
@saved_posts_bp.route(
    "/posts/<int:post_id>/save-status",
    methods=["GET"]
)
@jwt_required()
def get_save_status(post_id):

    user_id = int(get_jwt_identity())

    post = db.session.get(Post, post_id)

    if not post:
        return jsonify({
            "status": "error",
            "message": "Post not found"
        }), 404

    is_saved = SavedPost.query.filter_by(
        user_id=user_id,
        post_id=post_id
    ).first() is not None

    return jsonify({
        "status": "success",
        "post_id": post_id,
        "is_saved": is_saved
    }), 200


# GET ALL SAVED POSTS OF LOGGED-IN USER
@saved_posts_bp.route(
    "/saved-posts",
    methods=["GET"]
)
@jwt_required()
def get_saved_posts():

    user_id = int(get_jwt_identity())

    saved_posts = (
        db.session.query(SavedPost, Post, User.username)
        .join(Post, Post.id == SavedPost.post_id)
        .join(User, User.id == Post.user_id)
        .filter(SavedPost.user_id == user_id)
        .order_by(
            SavedPost.created_at.desc(),
            SavedPost.id.desc()
        )
        .all()
    )

    saved_posts_list = []

    for saved_record, post, username in saved_posts:

        saved_posts_list.append({
            "id": post.id,
            "user_id": post.user_id,
            "username": username,
            "content": post.content,
            "created_at": (
                post.created_at.isoformat()
                if post.created_at else None
            ),
            "saved_at": (
                saved_record.created_at.isoformat()
                if saved_record.created_at else None
            ),
            "is_saved": True
        })

    return jsonify({
        "status": "success",
        "saved_posts": saved_posts_list,
        "total": len(saved_posts_list)
    }), 200
