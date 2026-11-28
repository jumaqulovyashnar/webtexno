import django_filters

from apps.clients.models import Client


class ClientFilter(django_filters.FilterSet):
    company_name = django_filters.CharFilter(lookup_expr='icontains')
    created_by = django_filters.UUIDFilter(field_name='created_by_id')
    has_company = django_filters.BooleanFilter(method='filter_has_company')
    created_from = django_filters.DateFilter(field_name='created_at', lookup_expr='date__gte')
    created_to = django_filters.DateFilter(field_name='created_at', lookup_expr='date__lte')

    class Meta:
        model = Client
        fields = ['company_name', 'created_by', 'has_company', 'created_from', 'created_to']

    def filter_has_company(self, queryset, name, value):
        return queryset.exclude(company_name='') if value else queryset.filter(company_name='')
