from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models.comment import Comment
from app.models.post import Post
from app.models.notification import Notification


comments_bp = Blueprint("comments", __name__)


# GET COMMENTS FOR A POST
@comments_bp.route("/posts/<int:post_id>/comments", methods=["GET"])
def get_comments(post_id):

    post = db.session.get(Post, post_id)

    if not post:
        return jsonify({
            "status": "error",
            "message": "Post not found"
        }), 404

    comments = Comment.query.filter_by(
        post_id=post_id
    ).order_by(Comment.created_at.asc()).all()

    result = []

    for comment in comments:
        result.append({
            "id": comment.id,
            "user_id": comment.user_id,
            "post_id": comment.post_id,
            "username": comment.author.username,
            "content": comment.content,
            "created_at": comment.created_at.isoformat()
        })

    return jsonify({
        "status": "success",
        "comments": result
    }), 200


# CREATE A COMMENT
@comments_bp.route("/posts/<int:post_id>/comments", methods=["POST"])
@jwt_required()
def create_comment(post_id):

    user_id = int(get_jwt_identity())

    post = db.session.get(Post, post_id)

    if not post:
        return jsonify({
            "status": "error",
            "message": "Post not found"
        }), 404

    data = request.get_json(silent=True) or {}
    content = data.get("content", "")

    if not isinstance(content, str) or not content.strip():
        return jsonify({
            "status": "error",
            "message": "Comment cannot be empty"
        }), 400

    comment = Comment(
        user_id=user_id,
        post_id=post_id,
        content=content.strip()
    )

    try:
        db.session.add(comment)
        db.session.flush()

        if post.user_id != user_id:
            notification = Notification(
                recipient_id=post.user_id,
                actor_id=user_id,
                notification_type="comment",
                entity_type="post",
                entity_id=post_id
            )
            db.session.add(notification)

        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Comment created successfully!",
            "comment": {
                "id": comment.id,
                "user_id": comment.user_id,
                "post_id": comment.post_id,
                "username": comment.author.username,
                "content": comment.content,
                "created_at": comment.created_at.isoformat()
            }
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to create comment"
        }), 500


# UPDATE A COMMENT
@comments_bp.route("/comments/<int:comment_id>", methods=["PUT"])
@jwt_required()
def update_comment(comment_id):

    user_id = int(get_jwt_identity())
    comment = db.session.get(Comment, comment_id)

    if not comment:
        return jsonify({
            "status": "error",
            "message": "Comment not found"
        }), 404

    if comment.user_id != user_id:
        return jsonify({
            "status": "error",
            "message": "You cannot edit someone else's comment"
        }), 403

    data = request.get_json(silent=True) or {}
    content = data.get("content", "")

    if not isinstance(content, str) or not content.strip():
        return jsonify({
            "status": "error",
            "message": "Comment cannot be empty"
        }), 400

    comment.content = content.strip()

    try:
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Comment updated successfully!",
            "comment": {
                "id": comment.id,
                "user_id": comment.user_id,
                "post_id": comment.post_id,
                "username": comment.author.username,
                "content": comment.content,
                "created_at": comment.created_at.isoformat()
            }
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to update comment"
        }), 500


# DELETE A COMMENT
@comments_bp.route("/comments/<int:comment_id>", methods=["DELETE"])
@jwt_required()
def delete_comment(comment_id):

    user_id = int(get_jwt_identity())
    comment = db.session.get(Comment, comment_id)

    if not comment:
        return jsonify({
            "status": "error",
            "message": "Comment not found"
        }), 404

    if comment.user_id != user_id:
        return jsonify({
            "status": "error",
            "message": "You cannot delete someone else's comment"
        }), 403

    try:
        db.session.delete(comment)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Comment deleted successfully!"
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to delete comment"
        }), 500

