import argparse

import cv2
import pytesseract
from PIL import Image


def main():
    parser = argparse.ArgumentParser(description="Inspect a frame from a local video. By default print its visible text.")
    parser.add_argument("file")
    parser.add_argument("seconds", type=float)
    parser.add_argument("--image", help="Save the frame as an image in a writable directory")
    parser.add_argument("--lang", default="chi_sim+eng")
    args = parser.parse_args()
    video = cv2.VideoCapture(args.file)
    try:
        video.set(cv2.CAP_PROP_POS_MSEC, args.seconds * 1000)
        found, frame = video.read()
    finally:
        video.release()
    if not found:
        parser.error("No video frame at the requested time")
    image = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    if args.image:
        image.save(args.image)
    else:
        print(pytesseract.image_to_string(image, lang=args.lang))


if __name__ == "__main__":
    main()
