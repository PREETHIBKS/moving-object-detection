from flask import Flask, render_template, request, jsonify

import cv2
import numpy as np
import base64
import imutils

app = Flask(__name__)

# FAST ADAPTIVE BACKGROUND SUBTRACTOR

backSub = cv2.createBackgroundSubtractorMOG2(
    history=80,
    varThreshold=30,
    detectShadows=False
)

# MINIMUM MOVEMENT AREA

MIN_AREA = 700

# TEXT STABILITY

motionFrames = 0


@app.route("/")
def home():

    return render_template("index.html")


@app.route("/detect", methods=["POST"])
def detect():

    global motionFrames

    try:

        # RECEIVE IMAGE

        data = request.json["image"]

        encoded_data = data.split(",")[1]

        img_data = base64.b64decode(
            encoded_data
        )

        np_arr = np.frombuffer(
            img_data,
            np.uint8
        )

        frame = cv2.imdecode(
            np_arr,
            cv2.IMREAD_COLOR
        )

        if frame is None:

            return jsonify({
                "image": data
            })

        # RESIZE FRAME

        frame = imutils.resize(
            frame,
            width=900
        )

        # GRAYSCALE

        gray = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2GRAY
        )

        # BLUR

        blur = cv2.GaussianBlur(
            gray,
            (15, 15),
            0
        )

        # APPLY BACKGROUND SUBTRACTION

        fgMask = backSub.apply(
            blur,
            learningRate=0.08
        )

        # THRESHOLD

        _, thresh = cv2.threshold(
            fgMask,
            200,
            255,
            cv2.THRESH_BINARY
        )

        # REMOVE NOISE

        thresh = cv2.erode(
            thresh,
            None,
            iterations=1
        )

        thresh = cv2.dilate(
            thresh,
            None,
            iterations=3
        )

        # FIND CONTOURS

        contours = cv2.findContours(
            thresh.copy(),
            cv2.RETR_EXTERNAL,
            cv2.CHAIN_APPROX_SIMPLE
        )

        contours = imutils.grab_contours(
            contours
        )

        motionDetected = False

        # PROCESS CONTOURS

        for contour in contours:

            if cv2.contourArea(contour) < MIN_AREA:
                continue

            motionDetected = True

            (x, y, w, h) = cv2.boundingRect(
                contour
            )

            cv2.rectangle(
                frame,
                (x, y),
                (x + w, y + h),
                (0, 255, 0),
                3
            )

        # FAST TEXT RESPONSE

        if motionDetected:

            motionFrames = 6

        else:

            motionFrames -= 1

        # DISPLAY TEXT

        if motionFrames > 0:

            cv2.putText(
                frame,
                "MOVING OBJECT DETECTED",
                (20, 45),
                cv2.FONT_HERSHEY_SIMPLEX,
                1,
                (0, 0, 255),
                3
            )

        else:

            motionFrames = 0

            cv2.putText(
                frame,
                "NORMAL",
                (20, 45),
                cv2.FONT_HERSHEY_SIMPLEX,
                1,
                (0, 180, 0),
                3
            )

        # ENCODE OUTPUT

        _, buffer = cv2.imencode(
            ".jpg",
            frame,
            [int(cv2.IMWRITE_JPEG_QUALITY), 70]
        )

        jpg_as_text = base64.b64encode(
            buffer
        ).decode("utf-8")

        return jsonify({
            "image":
            "data:image/jpeg;base64,"
            + jpg_as_text
        })

    except Exception as e:

        print("ERROR:", e)

        return jsonify({
            "image": request.json["image"]
        })


if __name__ == "__main__":

    app.run(
        debug=True,
        threaded=True
    )