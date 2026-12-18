from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("duels", "0002_auditjob")]
    operations = [
        migrations.AddField(
            model_name="duel",
            name="is_public",
            field=models.BooleanField(default=False),
        ),
    ]
