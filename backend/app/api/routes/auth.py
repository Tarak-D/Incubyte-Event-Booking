from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.exceptions import ApiError
from app.core.security import create_access_token, verify_password
from app.db.session import get_db
from app.models.user import User, UserRole
from app.schemas.auth import AuthTokenResponse, LoginRequest, RegisterRequest, UserResponse
from app.services.auth_service import create_customer, is_email_unique_violation

router = APIRouter(prefix="/api/auth", tags=["authentication"])


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    request: RegisterRequest,
    session: Session = Depends(get_db),
) -> UserResponse:
    email = str(request.email)
    try:
        with session.begin():
            existing_user_id = session.scalar(
                select(User.id).where(User.email == email)
            )
            if existing_user_id is not None:
                raise ApiError(
                    status_code=status.HTTP_409_CONFLICT,
                    code="DUPLICATE_EMAIL",
                    message="An account with this email already exists.",
                )

            user = create_customer(
                session=session,
                name=request.name,
                email=email,
                password=request.password.get_secret_value(),
            )
            session.refresh(user)
            response = UserResponse.model_validate(user)
    except IntegrityError as error:
        if is_email_unique_violation(error):
            raise ApiError(
                status_code=status.HTTP_409_CONFLICT,
                code="DUPLICATE_EMAIL",
                message="An account with this email already exists.",
            ) from error
        raise

    return response


@router.post("/login", response_model=AuthTokenResponse)
def login(
    request: LoginRequest,
    session: Session = Depends(get_db),
) -> AuthTokenResponse:
    email = str(request.email)
    user = session.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(
        request.password.get_secret_value(),
        user.password_hash,
    ):
        raise ApiError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_CREDENTIALS",
            message="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return AuthTokenResponse(
        access_token=create_access_token(user.id),
        role=user.role,
    )
