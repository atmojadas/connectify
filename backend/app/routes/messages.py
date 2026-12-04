from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import or_, and_, func

from app import db
from app.models.message import Message
from app.models.user import User
from app.models.notification import Notification


messages_bp = Blueprint("messages", __name__)


# SEND A MESSAGE
@messages_bp.route("/messages/<int:user_id>", methods=["POST"])
@jwt_required()
def send_message(user_id):

    sender_id = int(get_jwt_identity())

    if sender_id == user_id:
        return jsonify({
            "status": "error",
            "message": "You cannot message yourself"
        }), 400

    receiver = db.session.get(User, user_id)

    if not receiver:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    sender = db.session.get(User, sender_id)

    if not sender:
        return jsonify({
            "status": "error",
            "message": "Authenticated user not found"
        }), 404

    data = request.get_json(silent=True) or {}
    content = data.get("content", "")

    if not isinstance(content, str) or not content.strip():
        return jsonify({
            "status": "error",
            "message": "Message cannot be empty"
        }), 400

    message = Message(
        sender_id=sender_id,
        receiver_id=user_id,
        content=content.strip()
    )

    try:
        db.session.add(message)
        db.session.flush()

        notification = Notification(
            recipient_id=user_id,
            actor_id=sender_id,
            notification_type="message",
            entity_type="message",
            entity_id=message.id
        )

        db.session.add(notification)
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Message sent successfully",
            "data": {
                "id": message.id,
                "sender_id": message.sender_id,
                "receiver_id": message.receiver_id,
                "content": message.content,
                "is_read": message.is_read,
                "created_at": message.created_at.isoformat()
            }
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to send message"
        }), 500


# GET CONVERSATION
@messages_bp.route("/messages/<int:user_id>", methods=["GET"])
@jwt_required()
def get_conversation(user_id):

    current_user_id = int(get_jwt_identity())

    other_user = db.session.get(User, user_id)

    if not other_user:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    messages = Message.query.filter(
        or_(
            and_(
                Message.sender_id == current_user_id,
                Message.receiver_id == user_id
            ),
            and_(
                Message.sender_id == user_id,
                Message.receiver_id == current_user_id
            )
        )
    ).order_by(Message.created_at.asc(), Message.id.asc()).all()

    result = []

    for message in messages:
        result.append({
            "id": message.id,
            "sender_id": message.sender_id,
            "receiver_id": message.receiver_id,
            "content": message.content,
            "is_read": message.is_read,
            "created_at": message.created_at.isoformat()
        })

    return jsonify({
        "status": "success",
        "conversation_with": {
            "id": other_user.id,
            "username": other_user.username
        },
        "messages": result
    }), 200


# LIST CONVERSATIONS
@messages_bp.route("/conversations", methods=["GET"])
@jwt_required()
def get_conversations():

    current_user_id = int(get_jwt_identity())

    latest_messages = (
        db.session.query(
            func.max(Message.id).label("latest_message_id")
        )
        .filter(
            or_(
                Message.sender_id == current_user_id,
                Message.receiver_id == current_user_id
            )
        )
        .group_by(
            func.least(Message.sender_id, Message.receiver_id),
            func.greatest(Message.sender_id, Message.receiver_id)
        )
        .subquery()
    )

    messages = (
        db.session.query(Message)
        .join(
            latest_messages,
            Message.id == latest_messages.c.latest_message_id
        )
        .order_by(Message.created_at.desc(), Message.id.desc())
        .all()
    )

    conversations = []

    for message in messages:

        other_user_id = (
            message.receiver_id
            if message.sender_id == current_user_id
            else message.sender_id
        )

        other_user = db.session.get(User, other_user_id)

        if not other_user:
            continue

        unread_count = Message.query.filter_by(
            sender_id=other_user_id,
            receiver_id=current_user_id,
            is_read=False
        ).count()

        conversations.append({
            "user": {
                "id": other_user.id,
                "username": other_user.username
            },
            "last_message": {
                "id": message.id,
                "sender_id": message.sender_id,
                "content": message.content,
                "created_at": message.created_at.isoformat()
            },
            "unread_count": unread_count
        })

    return jsonify({
        "status": "success",
        "conversations": conversations
    }), 200


# MARK CONVERSATION MESSAGES AS READ
@messages_bp.route("/messages/<int:user_id>/read", methods=["PATCH"])
@jwt_required()
def mark_messages_read(user_id):

    current_user_id = int(get_jwt_identity())

    other_user = db.session.get(User, user_id)

    if not other_user:
        return jsonify({
            "status": "error",
            "message": "User not found"
        }), 404

    try:
        Message.query.filter_by(
            sender_id=user_id,
            receiver_id=current_user_id,
            is_read=False
        ).update(
            {"is_read": True},
            synchronize_session=False
        )

        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Messages marked as read"
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to mark messages as read"
        }), 500


# GET UNREAD MESSAGE COUNT
@messages_bp.route("/messages/unread-count", methods=["GET"])
@jwt_required()
def get_unread_message_count():

    current_user_id = int(get_jwt_identity())

    unread_count = Message.query.filter_by(
        receiver_id=current_user_id,
        is_read=False
    ).count()

    return jsonify({
        "status": "success",
        "unread_count": unread_count
    }), 200
