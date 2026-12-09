from django.db import migrations, models


def raise_daily_portion(apps, schema_editor):
    AppSettings = apps.get_model('core', 'AppSettings')
    AppSettings.objects.filter(daily_session_tasks_count=5).update(daily_session_tasks_count=15)


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0005_alter_appsettings_free_daily_tasks_limit'),
    ]

    operations = [
        migrations.AlterField(
            model_name='appsettings',
            name='daily_session_tasks_count',
            field=models.PositiveSmallIntegerField(
                default=15,
                help_text='Короткая порция «на сегодня». Не лимит: учебник, бланки и тренировка остаются.',
                verbose_name='Заданий в ежедневной сессии',
            ),
        ),
        migrations.RunPython(raise_daily_portion, migrations.RunPython.noop),
    ]
