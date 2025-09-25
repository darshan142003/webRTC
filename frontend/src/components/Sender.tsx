import { useEffect, useState } from "react"

export default function Sender() {
    const [socket, setSocket] = useState<WebSocket | null>(null);

    useEffect(() => {
        const socket = new WebSocket("ws://localhost:8080")
        setSocket(socket);
        socket.onopen = () => {
            socket.send(JSON.stringify({ type: 'sender' }))
        }


    }, [])

    async function startSendingVideo() {

        if (!socket) return;

        const pc = new RTCPeerConnection();

        pc.onnegotiationneeded = async () => {
            console.log("negotiation sent")
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket?.send(JSON.stringify({ type: "createOffer", sdp: pc.localDescription }))
        }

        pc.onicecandidate = (event) => {
            console.log(event);
            if (event.candidate) {
                socket?.send(JSON.stringify({ type: 'iceCandidate', candidate: event.candidate }));
            }
        }

        socket.onmessage = async (event) => {
            const message = JSON.parse(event.data);

            if (message.type === "createAnswer") {
                await pc.setRemoteDescription(message.sdp);
            }
            else if (message.type === "iceCandidate") {
                await pc.addIceCandidate(message.candidate);
            }

        }

        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        pc.addTrack(stream.getVideoTracks()[0]);
    }

    return (
        <>
            <div>Sender</div>
            <button onClick={startSendingVideo}>send video</button>
        </>
    )
}
