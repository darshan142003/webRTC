import { useEffect, useRef, useState } from "react";

export default function Receiver() {
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const pcRef = useRef<RTCPeerConnection | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);

    useEffect(() => {
        const pc = new RTCPeerConnection();
        pcRef.current = pc;

        // Attach remote track handler EARLY
        pc.ontrack = (event) => {
            console.log("Remote track received:", event.track);
            if (videoRef.current) {
                if (!videoRef.current.srcObject) {
                    videoRef.current.srcObject = new MediaStream();
                }
                (videoRef.current.srcObject as MediaStream).addTrack(event.track);

                videoRef.current.play().catch(err => console.error("Play error:", err));
            }
        };


        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket?.send(
                    JSON.stringify({ type: "iceCandidate", candidate: event.candidate })
                );
            }
        };

        const ws = new WebSocket("ws://localhost:8080");
        setSocket(ws);

        ws.onopen = () => {
            ws.send(JSON.stringify({ type: "receiver" }));
        };

        ws.onmessage = async (event) => {
            const message = JSON.parse(event.data);

            if (message.type === "createOffer") {
                console.log("Offer received:", message.sdp);
                await pc.setRemoteDescription(message.sdp);

                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);

                ws.send(JSON.stringify({ type: "createAnswer", sdp: answer }));
            } else if (message.type === "iceCandidate") {
                console.log("Adding ICE candidate:", message.candidate);
                try {
                    await pc.addIceCandidate(message.candidate);
                } catch (err) {
                    console.error("Error adding ICE candidate:", err);
                }
            }
        };

    }, []);

    return (
        <div>
            <h2>Receiver</h2>
            <video ref={videoRef} autoPlay playsInline muted></video>
        </div>
    );
}
