// src/hooks/useWebRTC.js
import { useRef, useState, useEffect, useCallback } from "react";
import socketService from "../services/socket.service";

const ICE_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function useWebRTC({ callState, onCallEnded }) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);

  const pcRef = useRef(null);
  const remoteUserRef = useRef(null);
  // FIX BUG 1: Buffer ICE candidates khi chưa có remoteDescription
  const iceCandidateBuffer = useRef([]);
  const remoteDescSet = useRef(false);

  const createPC = useCallback((targetUserId) => {
    if (pcRef.current) pcRef.current.close();

    const pc = new RTCPeerConnection(ICE_CONFIG);
    remoteUserRef.current = targetUserId;
    remoteDescSet.current = false;
    iceCandidateBuffer.current = [];

    pc.ontrack = (e) => {
      setRemoteStream(e.streams[0]);
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socketService.sendIceCandidate(targetUserId, e.candidate);
      }
    };

    pcRef.current = pc;
    return pc;
  }, []);

  const getStream = useCallback(async (callType) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callType === "video",
    });
    setLocalStream(stream);
    return stream;
  }, []);

  // Helper: setRemoteDescription + flush ICE buffer
  const setRemoteDescAndFlush = useCallback(async (desc) => {
    if (!pcRef.current) return;
    await pcRef.current.setRemoteDescription(new RTCSessionDescription(desc));
    remoteDescSet.current = true;

    // Flush buffered ICE candidates
    for (const candidate of iceCandidateBuffer.current) {
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.error("ICE flush error:", e);
      }
    }
    iceCandidateBuffer.current = [];
  }, []);

  const startOutgoingCall = useCallback(async (targetUserId, callType) => {
    console.log("🟠 startOutgoingCall called", targetUserId);
    const stream = await getStream(callType);
    const pc = createPC(targetUserId);
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socketService.sendOffer(targetUserId, offer);
  }, [createPC, getStream]);

  const startIncomingCall = useCallback(async (fromUserId, offer, callType) => {
    const stream = await getStream(callType);
    const pc = createPC(fromUserId);
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    // FIX BUG 3: setRemoteDescription trước, rồi mới flush ICE
    await setRemoteDescAndFlush(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socketService.sendAnswer(fromUserId, answer);
  }, [createPC, getStream, setRemoteDescAndFlush]);

  const handleAnswer = useCallback(async (answer) => {
    if (!pcRef.current) return;
    // FIX BUG 3: flush ICE buffer sau khi set answer
    await setRemoteDescAndFlush(answer);
  }, [setRemoteDescAndFlush]);

  // FIX BUG 1: Buffer ICE nếu remoteDescription chưa được set
  const handleIceCandidate = useCallback(async (candidate) => {
    if (!pcRef.current) return;
    if (!remoteDescSet.current) {
      iceCandidateBuffer.current.push(candidate);
      return;
    }
    try {
      await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (e) {
      console.error("ICE error:", e);
    }
  }, []);

  const cleanup = useCallback(() => {
    localStream?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    pcRef.current = null;
    remoteDescSet.current = false;
    iceCandidateBuffer.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setIsMicOn(true);
    setIsCameraOn(true);
  }, [localStream]);

  const toggleMic = useCallback(() => {
    if (!localStream) return;
    localStream.getAudioTracks().forEach((t) => { t.enabled = !t.enabled; });
    setIsMicOn((v) => !v);
  }, [localStream]);

  const toggleCamera = useCallback(() => {
    if (!localStream) return;
    localStream.getVideoTracks().forEach((t) => { t.enabled = !t.enabled; });
    setIsCameraOn((v) => !v);
  }, [localStream]);

  // FIX BUG 2: Đăng ký listener đúng cách (off trước, on sau)
  useEffect(() => {
    const onAnswer = ({ answer }) => handleAnswer(answer);
    const onIce = ({ candidate }) => handleIceCandidate(candidate);

    socketService.onWebRTCAnswer(onAnswer);
    socketService.onWebRTCIceCandidate(onIce);

    return () => {
      socketService.off("webrtc:answer", onAnswer);
      socketService.off("webrtc:ice-candidate", onIce);
    };
  }, [handleAnswer, handleIceCandidate]);

  return {
    localStream, remoteStream,
    isMicOn, isCameraOn,
    startOutgoingCall, startIncomingCall,
    cleanup, toggleMic, toggleCamera,
  };
}