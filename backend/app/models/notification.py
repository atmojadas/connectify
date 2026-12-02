
from app import db
from sqlalchemy.sql import func


class Notification(db.Model):

    __tablename__ = "notifications"

    # Unique notification ID
    id = db.Column(
        db.Integer,
        primary_key=True
    )

    # User who receives the notification
    recipient_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # User who triggered the notification
    actor_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    # Type: follow, like, comment, reply, mention, message
    notification_type = db.Column(
        db.String(30),
        nullable=False
    )

    # Related content type: post, comment, reel, story, etc.
    entity_type = db.Column(
        db.String(30),
        nullable=True
    )

    # ID of the related content
    entity_id = db.Column(
        db.Integer,
        nullable=True
    )

    # Whether the notification has been read
    is_read = db.Column(
        db.Boolean,
        nullable=False,
        default=False,
        server_default=db.false()
    )

    # Notification creation timestamp
    created_at = db.Column(
        db.DateTime,
        server_default=func.current_timestamp()
    )

    def __repr__(self):
        return (
            f"<Notification recipient={self.recipient_id} "
            f"type={self.notification_type}>"
        )
