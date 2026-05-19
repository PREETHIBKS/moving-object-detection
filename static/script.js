const homePage = document.getElementById("homePage");

const detectPage = document.getElementById("detectPage");

const startBtn = document.getElementById("startBtn");

const stopBtn = document.getElementById("stopBtn");

const video = document.getElementById("video");

const canvas = document.getElementById("canvas");

const ctx = canvas.getContext("2d");

let stream;

let interval;

let processing = false;

/* START */

startBtn.onclick = async () => {

    homePage.style.display = "none";

    detectPage.style.display = "flex";

    stream = await navigator.mediaDevices.getUserMedia({
        video:true
    });

    video.srcObject = stream;

    interval = setInterval(sendFrame, 80);
};

/* STOP */

stopBtn.onclick = () => {

    clearInterval(interval);

    stream.getTracks().forEach(track => track.stop());

    detectPage.style.display = "none";

    homePage.style.display = "flex";
};

/* SEND FRAME */

async function sendFrame(){

    if(processing) return;

    if(video.videoWidth === 0) return;

    processing = true;

    const ratio = video.videoWidth / video.videoHeight;

    canvas.width = 900;

    canvas.height = 900 / ratio;

    ctx.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
    );

    const image = canvas.toDataURL(
        "image/jpeg",
        0.7
    );

    const response = await fetch("/detect",{

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({
            image:image
        })
    });

    const data = await response.json();

    const img = new Image();

    img.src = data.image;

    img.onload = () => {

        ctx.drawImage(
            img,
            0,
            0,
            canvas.width,
            canvas.height
        );

        processing = false;
    };
}