from django.apps import AppConfig
from django.db.utils import OperationalError
from django.db import connection


class HotelsConfig(AppConfig):
    name = 'hotels'

    def ready(self):
        from django.contrib.contenttypes.models import ContentType
        from .models import Hotel

        try:
            if 'django_content_type' in connection.introspection.table_names():
                hotel_ct = ContentType.objects.get_for_model(Hotel)
        except OperationalError:
            pass
