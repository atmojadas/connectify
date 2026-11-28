from app import db
from sqlalchemy.sql import func


class Follow(db.Model):

    __tablename__ = "follows"

    # Unique follow relationship ID
    id = db.Column(
        db.Integer,
        primary_key=True
    )

    # User who follows someone
    follower_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    # User being followed
    followed_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    # Date and time of the follow
    created_at = db.Column(
        db.DateTime,
        server_default=func.current_timestamp()
    )

    # Prevent duplicate follows and self-following
    __table_args__ = (
        db.UniqueConstraint(
            "follower_id",
            "followed_id",
            name="unique_follower_followed"
        ),
        db.CheckConstraint(
            "follower_id != followed_id",
            name="check_no_self_follow"
        ),
    )

    def __repr__(self):
        return f"<Follow {self.follower_id} -> {self.followed_id}>"