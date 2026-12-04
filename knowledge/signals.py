from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from knowledge.models import Topic, TopicExtraTask


@receiver(post_save, sender=TopicExtraTask)
@receiver(post_delete, sender=TopicExtraTask)
def keep_topic_extra_count(sender, instance, **kwargs):
    # bulk_create сигналы не шлёт: генераторы сами вызывают refresh_topic_extra_task_counts.
    if instance.topic_id:
        Topic(pk=instance.topic_id, extra_task_count=-1).refresh_extra_task_count()
