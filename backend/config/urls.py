from django.contrib import admin
from django.urls import path

from config.api_errors import json_404, json_500
from duels import exports, views

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", views.health),
    path("api/duels/", views.create_duel),
    path("api/duels/<slug:slug>/", views.get_duel),
    path("api/leaderboard/", views.leaderboard),
    path("api/jobs/", views.create_job),
    path("api/jobs/<uuid:job_id>/", views.job_status),
    path("api/jobs/<uuid:job_id>/events/", views.job_events),
    path("share/<slug:slug>/", exports.share_page),
    path("api/duels/<slug:slug>/og.png", exports.og_image),
    path("api/duels/<slug:slug>/report.pdf", exports.pdf_export),
    path("api/duels/<slug:slug>/badge.svg", exports.svg_badge),
]
handler404 = json_404
handler500 = json_500
