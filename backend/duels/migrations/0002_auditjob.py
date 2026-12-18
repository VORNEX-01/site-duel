import uuid

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("duels", "0001_initial")]
    operations = [
        migrations.CreateModel(
            name="AuditJob",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        primary_key=True,
                        default=uuid.uuid4,
                        editable=False,
                        serialize=False,
                    ),
                ),
                ("status", models.CharField(max_length=16, default="queued")),
                ("payload", models.JSONField(default=dict)),
                ("progress", models.JSONField(default=list)),
                ("error", models.CharField(max_length=500, blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
        ),
    ]
