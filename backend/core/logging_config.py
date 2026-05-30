"""Logging configuration using loguru"""
import logging
import sys
from loguru import logger
from core.config import settings


class InterceptHandler(logging.Handler):
    def emit(self, record):
        try:
            level = logger.level(record.levelname).name
        except ValueError:
            level = record.levelno
        frame, depth = sys._getframe(6), 6
        while frame and frame.f_code.co_filename == logging.__file__:
            frame = frame.f_back
            depth += 1
        logger.opt(depth=depth, exception=record.exc_info).log(level, record.getMessage())


def setup_logging():
    import os
    os.makedirs("./logs", exist_ok=True)
    logging.basicConfig(handlers=[InterceptHandler()], level=0, force=True)
    logger.remove()
    logger.add(sys.stdout, level=settings.LOG_LEVEL,
               format="<green>{time:HH:mm:ss}</green> | <level>{level}</level> | <cyan>{name}</cyan> — {message}")
    logger.add(settings.LOG_FILE, rotation="10 MB", retention="7 days",
               level="DEBUG", compression="zip")
