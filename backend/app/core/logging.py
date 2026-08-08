import logging
from logging.handlers import RotatingFileHandler
import os

log_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "logs")
os.makedirs(log_dir, exist_ok=True)
log_file = os.path.join(log_dir, "app.log")

formatter = logging.Formatter("%(asctime)s - %(levelname)s - %(name)s - %(message)s")
handler = RotatingFileHandler(log_file, maxBytes=5_000_000, backupCount=5)
handler.setFormatter(formatter)

logger = logging.getLogger("cricket_analytics")
logger.setLevel(logging.INFO)
logger.addHandler(handler)
logger.propagate = False

# expose a convenient function
def get_logger(name: str = "cricket_analytics"):
    """Return a child logger for the given module name."""
    return logger.getChild(name)
