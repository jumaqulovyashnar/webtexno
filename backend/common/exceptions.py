from rest_framework.exceptions import APIException
from rest_framework import status


class ServiceHttpError(APIException):
    """DRF standartiga mos xizmat xatosi (Ninja HttpError o'rniga)"""
    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        self.message = detail
        super().__init__(detail, code=status_code)
