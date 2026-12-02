
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models.notification import Notification
from app.models.user import User


notifications_bp = Blueprint("notifications", __name__)


# GET ALL NOTIFICATIONS FOR LOGGED-IN USER
@notifications_bp.route("/notifications", methods=["GET"])
@jwt_required()
def get_notifications():

    user_id = int(get_jwt_identity())

    limit = request.args.get("limit", 20, type=int)
    offset = request.args.get("offset", 0, type=int)

    limit = max(1, min(limit, 50))
    offset = max(0, offset)

    notifications = (
        db.session.query(Notification, User.username)
        .join(User, User.id == Notification.actor_id)
        .filter(Notification.recipient_id == user_id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(limit)
        .offset(offset)
        .all()
    )

    notification_list = []

    for notification, actor_username in notifications:

        notification_list.append({
            "id": notification.id,
            "actor_id": notification.actor_id,
            "actor_username": actor_username,
            "notification_type": notification.notification_type,
            "entity_type": notification.entity_type,
            "entity_id": notification.entity_id,
            "is_read": notification.is_read,
            "created_at": (
                notification.created_at.isoformat()
                if notification.created_at else None
            )
        })

    unread_count = Notification.query.filter_by(
        recipient_id=user_id,
        is_read=False
    ).count()

    return jsonify({
        "status": "success",
        "notifications": notification_list,
        "unread_count": unread_count
    }), 200


# GET UNREAD NOTIFICATION COUNT
@notifications_bp.route("/notifications/unread-count", methods=["GET"])
@jwt_required()
def get_unread_count():

    user_id = int(get_jwt_identity())

    count = Notification.query.filter_by(
        recipient_id=user_id,
        is_read=False
    ).count()

    return jsonify({
        "status": "success",
        "unread_count": count
    }), 200


# MARK ONE NOTIFICATION AS READ
@notifications_bp.route(
    "/notifications/<int:notification_id>/read",
    methods=["PATCH"]
)
@jwt_required()
def mark_notification_read(notification_id):

    user_id = int(get_jwt_identity())

    notification = Notification.query.filter_by(
        id=notification_id,
        recipient_id=user_id
    ).first()

    if not notification:
        return jsonify({
            "status": "error",
            "message": "Notification not found"
        }), 404

    notification.is_read = True

    try:
        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "Notification marked as read"
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to update notification"
        }), 500


# MARK ALL NOTIFICATIONS AS READ
@notifications_bp.route(
    "/notifications/read-all",
    methods=["PATCH"]
)
@jwt_required()
def mark_all_notifications_read():

    user_id = int(get_jwt_identity())

    try:

        Notification.query.filter_by(
            recipient_id=user_id,
            is_read=False
        ).update(
            {"is_read": True},
            synchronize_session=False
        )

        db.session.commit()

        return jsonify({
            "status": "success",
            "message": "All notifications marked as read"
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "status": "error",
            "message": "Unable to update notifications"
        }), 500
