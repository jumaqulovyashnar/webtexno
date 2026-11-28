import django_filters
from django.db.models import Case, IntegerField, Value, When

from apps.tasks.models import Task, TaskPriority, TaskStatus
from common.selectors import not_overdue, overdue

PRIORITY_RANK = Case(
    When(priority=TaskPriority.LOW, then=Value(1)),
    When(priority=TaskPriority.MEDIUM, then=Value(2)),
    When(priority=TaskPriority.HIGH, then=Value(3)),
    When(priority=TaskPriority.URGENT, then=Value(4)),
    output_field=IntegerField(),
)


class TaskFilter(django_filters.FilterSet):
    """
    TZ filtrlari: status, priority, assigned_to, client, due_date.
    Qo'shimcha: due_date_from / due_date_to oralig'i, overdue=true|false, unassigned=true.
    """
    status = django_filters.MultipleChoiceFilter(choices=TaskStatus.choices)
    priority = django_filters.MultipleChoiceFilter(choices=TaskPriority.choices)
    assigned_to = django_filters.UUIDFilter(field_name='assigned_to_id')
    client = django_filters.UUIDFilter(field_name='client_id')
    due_date = django_filters.DateFilter(field_name='due_date', lookup_expr='date')
    due_date_from = django_filters.DateFilter(field_name='due_date', lookup_expr='date__gte')
    due_date_to = django_filters.DateFilter(field_name='due_date', lookup_expr='date__lte')
    overdue = django_filters.BooleanFilter(method='filter_overdue')
    unassigned = django_filters.BooleanFilter(field_name='assigned_to', lookup_expr='isnull')

    class Meta:
        model = Task
        fields = ['status', 'priority', 'assigned_to', 'client', 'due_date',
                  'due_date_from', 'due_date_to', 'overdue', 'unassigned']

    def filter_overdue(self, queryset, name, value):
        return overdue(queryset) if value else not_overdue(queryset)
