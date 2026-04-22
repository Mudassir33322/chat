import React, { useState, useEffect, useRef, useCallback } from 'react';
import Peer from 'peerjs';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import CallOverlay from './components/CallOverlay';
import { ProfileModal } from './components/Modals';
import { Phone, X, Clipboard, Edit2, Trash2 } from 'lucide-react';
import './App.css';

const sendSound = new Audio('/audio/send.mp3');
const receiveSound = new Audio('/audio/receive.mp3');
const ringtone = new Audio('/audio/ringtone.mp3');
ringtone.loop = true;
ringtone.volume = 0.8;

function App() {
  const [myId, setMyId] = useState(() => localStorage.getItem('wa_myId') || '');
  const [displayName, setDisplayName] = useState(() => localStorage.getItem('wa_displayName') || 'User');
  const [profileAbout, setProfileAbout] = useState(() => localStorage.getItem('wa_profileAbout') || 'Available');
  const [profilePic, setProfilePic] = useState(() => localStorage.getItem('wa_profilePic') || '');
  
  const [peer, setPeer] = useState(null);
  const [connections, setConnections] = useState({});
  const [chats, setChats] = useState(() => JSON.parse(localStorage.getItem('wa_chats') || '[]'));
  const [peerProfiles, setPeerProfiles] = useState(() => JSON.parse(localStorage.getItem('wa_peerProfiles') || '{}'));
  const [messages, setMessages] = useState(() => JSON.parse(localStorage.getItem('wa_messages') || '{}'));
  
  const [activeChat, setActiveChat] = useState(null);
  const [input, setInput] = useState('');
  const [newChatId, setNewChatId] = useState('');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('wa_darkMode') === 'true');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [typingStatus, setTypingStatus] = useState({});
  const [msgMenu, setMsgMenu] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [isCallActive, setIsCallActive] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isVideoCall, setIsVideoCall] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [currentCall, setCurrentCall] = useState(null);
  
  const chatBodyRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const callTimerRef = useRef(null);
  const peerRef = useRef(null);
  const connectionsRef = useRef({});
  const localStreamRef = useRef(null);

  useEffect(() => {
    // Check for HTTPS
    if (window.location.protocol === 'http:' && window.location.hostname !== 'localhost') {
      alert("Warning: Camera and Microphone access usually require HTTPS. Please use a secure connection.");
    }
  }, []);

  useEffect(() => {
    connectionsRef.current = connections;
  }, [connections]);

  useEffect(() => {
    localStorage.setItem('wa_chats', JSON.stringify(chats));
    localStorage.setItem('wa_messages', JSON.stringify(messages));
    localStorage.setItem('wa_peerProfiles', JSON.stringify(peerProfiles));
    localStorage.setItem('wa_displayName', displayName);
    localStorage.setItem('wa_profilePic', profilePic);
    localStorage.setItem('wa_profileAbout', profileAbout);
    localStorage.setItem('wa_darkMode', String(darkMode));
    if (darkMode) document.body.classList.add('dark');
    else document.body.classList.remove('dark');
  }, [chats, messages, peerProfiles, displayName, profilePic, profileAbout, darkMode]);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, activeChat]);

  const endCallLocally = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    setIsCallActive(false);
    setCurrentCall(null);
    ringtone.pause();
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
  }, []);

  const connectToPeer = useCallback((id) => {
    if (!id || !peerRef.current) return;
    if (connectionsRef.current[id]?.open) return;
    setIsConnecting(true);
    const conn = peerRef.current.connect(id);
    conn.on('open', () => {
      setConnections(prev => ({ ...prev, [id]: conn }));
      setIsConnecting(false);
      conn.send({ type: 'profile-sync', name: displayName, pic: profilePic });
    });
    conn.on('data', (data) => {
      if (data.type === 'profile-sync') {
        setPeerProfiles(prev => ({ ...prev, [id]: { name: data.name, pic: data.pic } }));
      } else if (data.type === 'typing') {
        setTypingStatus(prev => ({ ...prev, [id]: data.isTyping }));
      } else if (data.type === 'edit') {
        setMessages(prev => ({ ...prev, [id]: prev[id]?.map(m => m.id === data.msgId ? { ...m, text: data.newText, edited: true } : m) }));
      } else if (data.type === 'delete') {
        setMessages(prev => ({ ...prev, [id]: prev[id]?.filter(m => m.id !== data.msgId) }));
      } else if (data.type === 'call-end') {
        endCallLocally();
      } else if (data.type === 'ack') {
        setMessages(prev => ({ ...prev, [id]: prev[id]?.map(m => m.id === data.msgId ? { ...m, status: 'delivered' } : m) }));
      } else {
        receiveSound.play().catch(() => {});
        const newMsg = { ...data, received: true, id: data.id || Date.now().toString() };
        setMessages(prev => ({ ...prev, [id]: [...(prev[id] || []), newMsg] }));
        conn.send({ type: 'ack', msgId: newMsg.id });
      }
    });
    conn.on('close', () => {
      setConnections(prev => {
        const n = { ...prev };
        delete n[id];
        return n;
      });
    });
    setChats(prev => prev.includes(id) ? prev : [...prev, id]);
  }, [displayName, profilePic, endCallLocally]);

  useEffect(() => {
    const savedId = localStorage.getItem('wa_myId');
    const newPeer = new Peer(savedId || undefined, {
      config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] }
    });

    newPeer.on('open', (id) => {
      setMyId(id);
      localStorage.setItem('wa_myId', id);
    });

    newPeer.on('connection', (conn) => {
      const peerId = conn.peer;
      setChats(prev => prev.includes(peerId) ? prev : [...prev, peerId]);
      conn.on('open', () => {
        setConnections(prev => ({ ...prev, [peerId]: conn }));
        conn.send({ type: 'profile-sync', name: displayName, pic: profilePic });
      });
      conn.on('data', (data) => {
        if (data.type === 'profile-sync') {
          setPeerProfiles(prev => ({ ...prev, [peerId]: { name: data.name, pic: data.pic } }));
        } else if (data.type === 'typing') {
          setTypingStatus(prev => ({ ...prev, [peerId]: data.isTyping }));
        } else if (data.type === 'edit') {
          setMessages(prev => ({ ...prev, [peerId]: prev[peerId]?.map(m => m.id === data.msgId ? { ...m, text: data.newText, edited: true } : m) }));
        } else if (data.type === 'delete') {
          setMessages(prev => ({ ...prev, [peerId]: prev[peerId]?.filter(m => m.id !== data.msgId) }));
        } else if (data.type === 'call-end') {
          endCallLocally();
        } else if (data.type === 'ack') {
          setMessages(prev => ({ ...prev, [peerId]: prev[peerId]?.map(m => m.id === data.msgId ? { ...m, status: 'delivered' } : m) }));
        } else {
          receiveSound.play().catch(() => {});
          const newMsg = { ...data, received: true, id: data.id || Date.now().toString() };
          setMessages(prev => ({ ...prev, [peerId]: [...(prev[peerId] || []), newMsg] }));
          conn.send({ type: 'ack', msgId: newMsg.id });
        }
      });
      conn.on('close', () => {
        setConnections(prev => {
          const n = { ...prev };
          delete n[peerId];
          return n;
        });
      });
    });

    newPeer.on('call', (call) => {
      setIncomingCall(call);
      ringtone.currentTime = 0;
      ringtone.play().catch(() => {});
    });

    newPeer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        localStorage.removeItem('wa_myId');
        window.location.reload();
      }
    });

    peerRef.current = newPeer;
    setPeer(newPeer);
    return () => { if(newPeer) newPeer.destroy(); };
  }, []);

  const handleChatSelect = (id) => {
    setActiveChat(id);
    connectToPeer(id);
    setNewChatId('');
  };

  const sendMsg = (e) => {
    if (e) e.preventDefault();
    if (!input.trim() || !activeChat) return;

    if (editingMsg) {
      if (connections[activeChat]?.open) {
        connections[activeChat].send({ type: 'edit', msgId: editingMsg.id, newText: input });
        setMessages(prev => ({ ...prev, [activeChat]: prev[activeChat].map(m => m.id === editingMsg.id ? { ...m, text: input, edited: true } : m) }));
      }
      setEditingMsg(null);
      setInput('');
      return;
    }

    const conn = connections[activeChat];
    if (!conn?.open) {
      connectToPeer(activeChat);
      return;
    }

    const msgId = Date.now().toString();
    const payload = {
      type: 'text',
      text: input,
      id: msgId,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      received: false
    };

    conn.send(payload);
    setMessages(prev => ({ ...prev, [activeChat]: [...(prev[activeChat] || []), { ...payload, status: 'sent' }] }));
    sendSound.play().catch(() => {});
    setInput('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file || !activeChat || !connections[activeChat]?.open) return;
    const reader = new FileReader();
    reader.onload = () => {
      const type = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file';
      const payload = {
        type,
        id: Date.now().toString(),
        fileName: file.name,
        fileData: reader.result,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        received: false
      };
      connections[activeChat].send(payload);
      setMessages(prev => ({ ...prev, [activeChat]: [...(prev[activeChat] || []), { ...payload, status: 'sent' }] }));
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Media devices not supported");
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      const chunks = [];
      mediaRecorderRef.current.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/ogg; codecs=opus' });
        const reader = new FileReader();
        reader.onload = () => {
          const payload = {
            type: 'audio',
            id: Date.now().toString(),
            fileData: reader.result,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            received: false
          };
          if (connections[activeChat]?.open) {
            connections[activeChat].send(payload);
            setMessages(prev => ({ ...prev, [activeChat]: [...(prev[activeChat] || []), { ...payload, status: 'sent' }] }));
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(t => t.stop());
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordDuration(0);
      recordingTimerRef.current = setInterval(() => setRecordDuration(p => p + 1), 1000);
    } catch (err) {
      console.error("Recording error:", err);
      alert("Microphone access denied or not supported. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    setIsRecording(false);
    clearInterval(recordingTimerRef.current);
  };

  const startCall = async (video) => {
    if (!activeChat || !peerRef.current) return;
    setIsVideoCall(video);
    setCallDuration(0);
    
    if (!connections[activeChat]?.open) {
      connectToPeer(activeChat);
    }

    // Small delay to ensure connection is ready if just connected
    setTimeout(async () => {
      try {
        const constraints = { 
          audio: true, 
          video: video ? { 
            width: { ideal: 1280 }, 
            height: { ideal: 720 },
            facingMode: "user"
          } : false 
        };
        
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (mediaErr) {
          if (video) {
            console.warn("Camera failed, trying audio only", mediaErr);
            stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            setIsVideoCall(false);
          } else {
            throw mediaErr;
          }
        }

        localStreamRef.current = stream;
        setLocalStream(stream);
        setIsCallActive(true);
        callTimerRef.current = setInterval(() => setCallDuration(p => p + 1), 1000);
        const call = peerRef.current.call(activeChat, stream, { metadata: { video: video && stream.getVideoTracks().length > 0, displayName } });
        setCurrentCall(call);
        call.on('stream', (rs) => {
          console.log("Received remote stream");
          setRemoteStream(rs);
        });
        call.on('close', () => endCallLocally());
        call.on('error', (err) => {
          console.error("Call error event:", err);
          endCallLocally();
        });
      } catch (err) {
        console.error('Call error:', err);
        alert("Could not access Camera or Microphone. Please ensure you have granted permissions and are using HTTPS.");
        setIsCallActive(false);
      }
    }, 500);
  };

  const answerCall = async () => {
    if (!incomingCall) return;
    ringtone.pause();
    setActiveChat(incomingCall.peer);
    
    const wantsVideo = incomingCall.metadata?.video;
    
    try {
      const constraints = { 
        audio: true, 
        video: wantsVideo ? { facingMode: "user" } : false 
      };
      
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (mediaErr) {
        if (wantsVideo) {
          console.warn("Camera failed on answer, trying audio only", mediaErr);
          stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        } else {
          throw mediaErr;
        }
      }

      localStreamRef.current = stream;
      setLocalStream(stream);
      setIsCallActive(true);
      callTimerRef.current = setInterval(() => setCallDuration(p => p + 1), 1000);
      incomingCall.answer(stream);
      setCurrentCall(incomingCall);
      incomingCall.on('stream', (rs) => setRemoteStream(rs));
      incomingCall.on('close', () => endCallLocally());
    } catch (err) {
      console.error('Answer error:', err);
      alert("Could not access Camera or Microphone for the call.");
      incomingCall.close();
      endCallLocally();
    }
    setIncomingCall(null);
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className={`app ${darkMode ? 'dark' : ''}`} onClick={() => { setMsgMenu(null); setShowEmojiPicker(false); }}>
      
      {isCallActive && (
        <CallOverlay
          activeChat={activeChat}
          peerProfiles={peerProfiles}
          isVideoCall={isVideoCall}
          remoteVideoRef={remoteVideoRef}
          remoteStream={remoteStream}
          localVideoRef={localVideoRef}
          localStream={localStream}
          endCall={() => {
            if (currentCall) currentCall.close();
            endCallLocally();
          }}
          duration={formatTime(callDuration)}
        />
      )}

      {incomingCall && (
        <div className="incoming-call-modal">
          <div className="incoming-info">
            <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${incomingCall.peer}`} alt="A" />
            <div>
              <span>{incomingCall.metadata?.displayName || incomingCall.peer.substring(0, 8)}</span>
              <p>Incoming {incomingCall.metadata?.video ? "Video" : "Voice"} Call...</p>
            </div>
          </div>
          <div className="incoming-actions">
            <button className="decline-btn" onClick={() => {
              ringtone.pause();
              incomingCall.close();
              setIncomingCall(null);
            }}>
              <X size={24} />
            </button>
            <button className="answer-btn" onClick={answerCall}>
              <Phone size={24} />
            </button>
          </div>
        </div>
      )}

      {msgMenu && (
        <div className="ctx-menu" style={{ top: msgMenu.y, left: msgMenu.x }}>
          <button onClick={() => {
            const m = messages[activeChat]?.find(x => x.id === msgMenu.id);
            if (m?.text) {
              navigator.clipboard.writeText(m.text);
            }
            setMsgMenu(null);
          }}>
            <Clipboard size={14} /> Copy
          </button>
          <button onClick={() => {
            const m = messages[activeChat]?.find(x => x.id === msgMenu.id);
            if (m?.text) {
              setEditingMsg(m);
              setInput(m.text);
            }
            setMsgMenu(null);
          }}>
            <Edit2 size={14} /> Edit
          </button>
          <button className="del" onClick={() => {
            const id = msgMenu.id;
            setMessages(prev => ({ ...prev, [activeChat]: prev[activeChat]?.filter(m => m.id !== id) }));
            if (connections[activeChat]?.open) connections[activeChat].send({ type: 'delete', msgId: id });
            setMsgMenu(null);
          }}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
      )}

      {showProfileModal && (
        <ProfileModal
          setShowProfileModal={setShowProfileModal}
          profilePic={profilePic}
          myId={myId}
          setProfilePic={setProfilePic}
          displayName={displayName}
          setDisplayName={setDisplayName}
          profileAbout={profileAbout}
          setProfileAbout={setProfileAbout}
          copySuccess={copySuccess}
          setCopySuccess={setCopySuccess}
        />
      )}

      <div className={`sidebar ${activeChat ? 'mobile-hidden' : ''}`}>
        <Sidebar
          profilePic={profilePic}
          myId={myId}
          setShowProfileModal={setShowProfileModal}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          newChatId={newChatId}
          setNewChatId={setNewChatId}
          handleChatSelect={handleChatSelect}
          chats={chats}
          activeChat={activeChat}
          peerProfiles={peerProfiles}
          messages={messages}
          typingStatus={typingStatus}
          connections={connections}
        />
      </div>

      <div className={`chat-window ${!activeChat ? 'mobile-hidden' : ''}`}>
        {activeChat ? (
          <ChatWindow
            activeChat={activeChat}
            peerProfiles={peerProfiles}
            connections={connections}
            messages={messages}
            typingStatus={typingStatus}
            chatBodyRef={chatBodyRef}
            setMsgMenu={setMsgMenu}
            startCall={startCall}
            input={input}
            handleInput={(e) => {
              setInput(e.target.value);
              if (activeChat && connections[activeChat]?.open) {
                clearTimeout(typingTimeoutRef.current);
                connections[activeChat].send({ type: 'typing', isTyping: true });
                typingTimeoutRef.current = setTimeout(() => {
                  connections[activeChat]?.send({ type: 'typing', isTyping: false });
                }, 2000);
              }
            }}
            sendMsg={sendMsg}
            editingMsg={editingMsg}
            setShowEmojiPicker={setShowEmojiPicker}
            showEmojiPicker={showEmojiPicker}
            setInput={setInput}
            onBack={() => setActiveChat(null)}
            handleFileUpload={handleFileUpload}
            isRecording={isRecording}
            formatTime={formatTime}
            recordDuration={recordDuration}
            stopRecording={stopRecording}
            startRecording={startRecording}
            isConnecting={isConnecting}
          />
        ) : (
          <div className="welcome">
            <div className="wel-content">
              <div className="wel-logo"><svg viewBox="0 0 100 100" width="80" height="80"><circle cx="50" cy="50" r="45" fill="#00a884"/><path d="M50 20c-16.5 0-30 13.5-30 30s13.5 30 30 30 30-13.5 30-30-13.5-30-30-30zm0 5c13.8 0 25 11.2 25 25s-11.2 25-25 25-25-11.2-25-25 11.2-25 25-25z" fill="#fff"/><circle cx="40" cy="45" r="5" fill="#fff"/><circle cx="60" cy="45" r="5" fill="#fff"/><path d="M35 65s5 10 15 10 15-10 15-10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg></div>
              <h1>WhatsApp Web P2P</h1>
              <p>Select a chat.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;