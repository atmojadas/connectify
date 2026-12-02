from app import db
from sqlalchemy.sql import func


class SavedPost(db.Model):

    __tablename__ = "saved_posts"

    # Unique bookmark ID
    id = db.Column(
        db.Integer,
        primary_key=True
    )

    # User who saved the post
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Post that was saved
    post_id = db.Column(
        db.Integer,
        db.ForeignKey("posts.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Time when the post was saved
    created_at = db.Column(
        db.DateTime,
        server_default=func.current_timestamp()
    )

    # Prevent duplicate bookmarks
    __table_args__ = (
        db.UniqueConstraint(
            "user_id",
            "post_id",
            name="unique_saved_post"
        ),
    )

    def __repr__(self):
        return f"<SavedPost user={self.user_id} post={self.post_id}>"