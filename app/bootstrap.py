from app.models.predict import _load_or_train_model


def bootstrap() -> None:
    _load_or_train_model()


if __name__ == "__main__":
    bootstrap()
