import React from 'react';
import { Phone, Video, MoreVertical, Sticker, Paperclip, Send, File, Download, Check, CheckCheck, Mic, ArrowLeft } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';

const ChatWindow = ({ 
  activeChat, peerProfiles, connections, messages, typingStatus, 
  chatBodyRef, setMsgMenu, startCall, input, handleInput, 
  sendMsg, editingMsg, setShowEmojiPicker, showEmojiPicker, 
  setInput, handleFileUpload, isRecording, formatTime, 
  recordDuration, stopRecording, startRecording, isConnecting, onBack 
}) => {
  return (
    <div className="chat-window">
      <div className="chat-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={22}/>
        </button>
        <img 
          src={peerProfiles[activeChat]?.pic || `https://api.dicebear.com/7.x/initials/svg?seed=${activeChat}`} 
          alt="A" 
          className="chat-avatar" 
        />
        <div className="chat-header-info">
          <h3>{peerProfiles[activeChat]?.name || activeChat.substring(0, 12)}</h3>
          <p>{isConnecting ? "connecting..." : (typingStatus[activeChat] ? "typing..." : (connections[activeChat]?.open ? "online" : "offline"))}</p>
        </div>
        <div className="chat-header-right">
          <button className="icon-btn" onClick={() => startCall(true)}><Video size={20}/></button>
          <button className="icon-btn" onClick={() => startCall(false)}><Phone size={20}/></button>
          <button className="icon-btn"><MoreVertical size={20}/></button>
        </div>
      </div>

      <div className="chat-body" ref={chatBodyRef}>
        {messages[activeChat]?.map(msg => (
          <div 
            key={msg.id} 
            className={`msg-container ${msg.received ? 'in' : 'out'}`} 
            onContextMenu={(e) => { e.preventDefault(); setMsgMenu({ id: msg.id, x: e.pageX, y: e.pageY }); }}
          >
            <div className={`bubble ${msg.received ? 'msg-in' : 'msg-out'}`}>
              {msg.type === 'image' && <img src={msg.fileData} className="msg-media" alt="sent" />}
              {msg.type === 'video' && <video src={msg.fileData} controls className="msg-media" />}
              {msg.type === 'audio' && <audio controls src={msg.fileData} className="msg-audio" />}
              {msg.type === 'file' && (
                <div className="file-bubble">
                  <File size={24}/>
                  <div className="file-details">
                    <span>{msg.fileName}</span>
                    <a href={msg.fileData} download={msg.fileName}><Download size={16}/></a>
                  </div>
                </div>
              )}
              {(!msg.type || msg.type === 'text') && <p>{msg.text}</p>}
              
              {msg.reactions?.length > 0 && (
                <div className="react-display">
                  {[...new Set(msg.reactions)].map((r, i) => <span key={i}>{r}</span>)}
                </div>
              )}
              
              <div className="meta">
                {msg.edited && <span className="edited">edited</span>}
                <span>{msg.timestamp}</span>
                {!msg.received && (
                  <span className={`status ${msg.status === 'delivered' ? 'read' : ''}`}>
                    {msg.status === 'delivered' ? <CheckCheck size={14}/> : <Check size={14}/>}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        {typingStatus[activeChat] && (
          <div className="msg-container in">
            <div className="typing-bubble">
              <div className="dot"></div><div className="dot"></div><div className="dot"></div>
            </div>
          </div>
        )}
      </div>

      <div className="chat-footer">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); setShowEmojiPicker(!showEmojiPicker) }}>
          <Sticker size={24} />
        </button>
        <label className="icon-btn">
          <Paperclip size={24} />
          <input type="file" hidden onChange={handleFileUpload} />
        </label>
        
        {isRecording ? (
          <div className="recording-pane">
            <div className="rec-dot"></div>
            <span>{formatTime(recordDuration)}</span>
            <button className="stop-rec" onClick={stopRecording}>Stop</button>
          </div>
        ) : (
          <form className="footer-form" onSubmit={sendMsg}>
            <input 
              value={input} 
              onChange={handleInput} 
              placeholder={editingMsg ? "Edit message..." : "Type a message"} 
            />
          </form>
        )}

        {input.trim() || isRecording ? (
          <button className="send-btn" onClick={sendMsg}><Send size={24} /></button>
        ) : (
          <button className="icon-btn" onClick={startRecording}><Mic size={24} /></button>
        )}

        {showEmojiPicker && (
          <div className="emoji-float" onClick={e => e.stopPropagation()}>
            <EmojiPicker onEmojiClick={e => { setInput(p => p + e.emoji); setShowEmojiPicker(false); }}/>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatWindow;
