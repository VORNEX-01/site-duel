import uuid

from django.db import models


class Duel(models.Model):
    slug = models.SlugField(unique=True, max_length=64)
    you_url = models.URLField()
    rival_url = models.URLField()
    you_score = models.PositiveSmallIntegerField()
    rival_score = models.PositiveSmallIntegerField()
    payload = models.JSONField()
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class AuditJob(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    status = models.CharField(max_length=16, default="queued")
    payload = models.JSONField(default=dict)
    progress = models.JSONField(default=list)
    error = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
