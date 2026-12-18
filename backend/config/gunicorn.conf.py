def on_starting(server):
    import os

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    import django

    django.setup()
    from duels.models import AuditJob

    AuditJob.objects.filter(status="running").update(
        status="failed", error="Job interrupted by server restart."
    )
