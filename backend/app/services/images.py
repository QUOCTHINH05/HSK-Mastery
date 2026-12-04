import base64
import io
import warnings
from dataclasses import dataclass

from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import Settings
from app.core.errors import APIError


@dataclass
class PreparedImage:
    encoded: str
    original_width: int
    original_height: int
    processed_width: int
    processed_height: int

    def metadata(self) -> dict:
        return {
            "original_width": self.original_width,
            "original_height": self.original_height,
            "processed_width": self.processed_width,
            "processed_height": self.processed_height,
            "resized": (self.original_width, self.original_height)
            != (self.processed_width, self.processed_height),
        }


def prepare_image(raw: bytes, content_type: str, settings: Settings) -> PreparedImage:
    if len(raw) > settings.max_upload_bytes:
        raise APIError(413, "IMAGE_TOO_LARGE", "Ảnh vượt giới hạn dung lượng.")
    allowed = {"image/jpeg": "JPEG", "image/png": "PNG"}
    if content_type not in allowed:
        raise APIError(415, "UNSUPPORTED_IMAGE_TYPE", "Chỉ nhận JPEG hoặc PNG.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as probe:
                if probe.format != allowed[content_type] or getattr(probe, "n_frames", 1) != 1:
                    raise APIError(415, "UNSUPPORTED_IMAGE_TYPE", "Định dạng ảnh không khớp hoặc ảnh động.")
                width, height = probe.size
                if width * height > settings.max_image_pixels:
                    raise APIError(413, "IMAGE_PIXEL_LIMIT", "Ảnh có quá nhiều pixel.")
                probe.verify()
            with Image.open(io.BytesIO(raw)) as source:
                image = ImageOps.exif_transpose(source)
                original_width, original_height = image.size
                # Flatten transparency onto white rather than turning text backgrounds black.
                rgba = image.convert("RGBA")
                image = Image.new("RGB", rgba.size, "white")
                image.paste(rgba, mask=rgba.getchannel("A"))
                image.thumbnail((settings.image_max_side, settings.image_max_side), Image.Resampling.LANCZOS)
                output = io.BytesIO()
                # PNG preserves small printed text and strips EXIF/other source metadata.
                image.save(output, format="PNG")
                return PreparedImage(
                    base64.b64encode(output.getvalue()).decode("ascii"),
                    original_width, original_height, *image.size,
                )
    except APIError:
        raise
    except (Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        raise APIError(413, "IMAGE_PIXEL_LIMIT", "Ảnh có quá nhiều pixel.") from exc
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError) as exc:
        raise APIError(422, "INVALID_IMAGE", "Không giải mã được ảnh.") from exc
