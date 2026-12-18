from django.db import models
class Duel(models.Model):
 slug=models.SlugField(unique=True,max_length=64); you_url=models.URLField(); rival_url=models.URLField(); you_score=models.PositiveSmallIntegerField(); rival_score=models.PositiveSmallIntegerField(); payload=models.JSONField(); created_at=models.DateTimeField(auto_now_add=True)
