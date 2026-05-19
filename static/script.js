const homePage = document.getElementById("homePage");
const detectPage = document.getElementById("detectPage");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let stream;
let animationId;

let backgroundSubtractor;

/* START */

startBtn.onclick = async () => {

    homePage.style.display = "none";

    detectPage.style.display = "flex";

    stream = await navigator.mediaDevices.getUserMedia({
        video:true
    });

    video.srcObject = stream;

    video.onloadedmetadata = () => {

        video.play();

        startDetection();
    };
};

/* STOP */

stopBtn.onclick = () => {

    cancelAnimationFrame(animationId);

    if(stream){

        stream.getTracks().forEach(track => track.stop());
    }

    detectPage.style.display = "none";

    homePage.style.display = "flex";
};

/* START DETECTION */

function startDetection(){

    const ratio = video.videoWidth / video.videoHeight;

    canvas.width = 640;

    canvas.height = 640 / ratio;

    backgroundSubtractor = new cv.BackgroundSubtractorMOG2(
        100,
        25,
        false
    );

    processVideo();
}

/* PROCESS VIDEO */

function processVideo(){

    ctx.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
    );

    let src = cv.imread(canvas);

    let gray = new cv.Mat();

    let blur = new cv.Mat();

    let fgmask = new cv.Mat();

    let thresh = new cv.Mat();

    cv.cvtColor(
        src,
        gray,
        cv.COLOR_RGBA2GRAY
    );

    cv.GaussianBlur(
        gray,
        blur,
        new cv.Size(15,15),
        0
    );

    backgroundSubtractor.apply(
        blur,
        fgmask
    );

    cv.threshold(
        fgmask,
        thresh,
        200,
        255,
        cv.THRESH_BINARY
    );

    let contours = new cv.MatVector();

    let hierarchy = new cv.Mat();

    cv.findContours(
        thresh,
        contours,
        hierarchy,
        cv.RETR_EXTERNAL,
        cv.CHAIN_APPROX_SIMPLE
    );

    let motionDetected = false;

    for(let i=0;i<contours.size();i++){

        let contour = contours.get(i);

        let area = cv.contourArea(contour);

        if(area < 800){
            continue;
        }

        motionDetected = true;

        let rect = cv.boundingRect(contour);

        cv.rectangle(
            src,
            new cv.Point(rect.x, rect.y),
            new cv.Point(rect.x + rect.width, rect.y + rect.height),
            [0,255,0,255],
            3
        );
    }

    /* TEXT */

    const text = motionDetected
        ? "MOVING OBJECT DETECTED"
        : "NORMAL";

    const color = motionDetected
        ? [255,0,0,255]
        : [0,180,0,255];

    cv.putText(
        src,
        text,
        new cv.Point(20,45),
        cv.FONT_HERSHEY_SIMPLEX,
        1,
        color,
        3
    );

    cv.imshow(canvas, src);

    src.delete();
    gray.delete();
    blur.delete();
    fgmask.delete();
    thresh.delete();
    contours.delete();
    hierarchy.delete();

    animationId = requestAnimationFrame(processVideo);
}