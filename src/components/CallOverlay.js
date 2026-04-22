import React, { useState, useEffect, useRef } from 'react';
import { PhoneOff, Mic, MicOff, Volume2, VolumeX, Video, VideoOff } from 'lucide-react';

const CallOverlay = ({ 
  activeChat, peerProfiles, isVideoCall, remoteVideoRef, 
  remoteStream, localVideoRef, localStream, endCall, duration
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const remoteAudioRef = useRef(null);

  useEffect(() => {
    if (remoteVideoRef && remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteVideoRef, remoteStream]);

  useEffect(() => {
    if (localVideoRef && localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localVideoRef, localStream]);

  useEffect(() => {
    if (remoteAudioRef.current && remoteStream && !isVideoCall) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, isVideoCall]);

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleSpeaker = () => {
    // Note: setSinkId is only supported in some browsers (Chrome/Edge)
    // and usually requires a user-selected device ID.
    // For now, we just toggle the UI state and mute/unmute the element.
    setIsSpeakerOn(!isSpeakerOn);
    if (remoteVideoRef.current) remoteVideoRef.current.muted = !isSpeakerOn;
    if (remoteAudioRef.current) remoteAudioRef.current.muted = !isSpeakerOn;
  };

  const toggleCamera = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsCameraOff(!isCameraOff);
    }
  };

  return (
    <div className="call-overlay">
      <div className="call-info">
        <img 
          src={peerProfiles[activeChat]?.pic || `https://api.dicebear.com/7.x/initials/svg?seed=${activeChat}`} 
          alt="P" 
          className="call-avatar" 
        />
        <h2>{peerProfiles[activeChat]?.name || activeChat?.substring(0, 10)}</h2>
        <p>{isVideoCall ? "Video Call" : "Voice Call"}</p>
        <span className="call-duration">{duration || "00:00"}</span>
      </div>
      
      {!isVideoCall && <audio ref={remoteAudioRef} autoPlay playsInline />}

      <div className="video-grid">
        {isVideoCall && (
          <>
            <video ref={remoteVideoRef} autoPlay playsInline className="remote-video" />
            <div className={`local-video-mini ${isCameraOff ? 'camera-off' : ''}`}>
              <video ref={localVideoRef} autoPlay playsInline muted className="local-video" />
              {isCameraOff && <div className="camera-off-overlay"><VideoOff size={24} /></div>}
            </div>
          </>
        )}
      </div>
      <div className="call-controls">
        <button className={`control-btn ${isMuted ? 'active' : ''}`} onClick={toggleMute} title={isMuted ? "Unmute" : "Mute"}>
          {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
        </button>
        <button className={`control-btn ${isSpeakerOn ? '' : 'active'}`} onClick={toggleSpeaker} title={isSpeakerOn ? "Speaker Off" : "Speaker On"}>
          {isSpeakerOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
        </button>
        {isVideoCall && (
          <button className={`control-btn ${isCameraOff ? 'active' : ''}`} onClick={toggleCamera} title={isCameraOff ? "Camera On" : "Camera Off"}>
            {isCameraOff ? <VideoOff size={24} /> : <Video size={24} />}
          </button>
        )}
        <button className="control-btn end-call-btn" onClick={endCall}>
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
};

export default CallOverlay;