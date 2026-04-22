import React, { useState } from 'react';
import { Search, Sun, Moon, Settings, MoreVertical } from 'lucide-react';

const Sidebar = ({ 
  profilePic, myId, setShowProfileModal, darkMode, setDarkMode, 
  newChatId, setNewChatId, handleChatSelect, chats, activeChat, 
  peerProfiles, messages, typingStatus, connections 
}) => {
  const [searchText, setSearchText] = useState('');

  const filteredChats = searchText 
    ? chats.filter(id => {
        const name = peerProfiles[id]?.name || id;
        return name.toLowerCase().includes(searchText.toLowerCase());
      })
    : chats;

  const getLastMessage = (id) => {
    if (typingStatus[id]) {
      return (
        <span className="typing-indicator">
          <span className="typing-dot"></span>
          <span className="typing-dot"></span>
          <span className="typing-dot"></span>
        </span>
      );
    }
    if (messages[id]?.length > 0) {
      const last = messages[id][messages[id].length - 1];
      if (last.type === 'image') return '📷 Photo';
      if (last.type === 'video') return '🎥 Video';
      if (last.type === 'audio') return '🎤 Voice';
      if (last.type === 'file') return `📎 ${last.fileName}`;
      return last.text;
    }
    return 'Start chat';
  };

  return (
    <div className="sidebar">
      <div className="sidebar-head">
        <img 
          src={profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${myId}`} 
          alt="Me" 
          onClick={() => setShowProfileModal(true)}
        />
        <div className="head-btns">
          <button className="icon-btn" onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? <Sun size={18}/> : <Moon size={18}/>}
          </button>
          <button className="icon-btn" onClick={() => setShowProfileModal(true)}>
            <Settings size={18}/>
          </button>
        </div>
      </div>
      
      <div className="search-bar">
        <div className="search-in">
          <Search size={16}/>
          <input 
            placeholder="Search or new chat" 
            value={newChatId} 
            onChange={e => setNewChatId(e.target.value)} 
            onKeyDown={e => e.key === 'Enter' && handleChatSelect(newChatId)}
          />
        </div>
      </div>

      <div className="chat-list">
        {chats.length === 0 ? (
          <div className="empty-chat">
            <p>No chats yet</p>
            <span>Enter an ID above to start chatting</span>
          </div>
        ) : (
          filteredChats.map(id => (
            <div 
              key={id} 
              className={`chat-item ${activeChat === id ? 'active' : ''}`} 
              onClick={() => handleChatSelect(id)}
            >
              <div className="avatar-wrap">
                <img src={peerProfiles[id]?.pic || `https://api.dicebear.com/7.x/initials/svg?seed=${id}`} alt="A" />
                {connections[id]?.open && <span className="online-badge"></span>}
              </div>
              <div className="chat-info">
                <div className="info-top">
                  <h3>{peerProfiles[id]?.name || id.substring(0, 10)}</h3>
                  <span className="time">
                    {messages[id]?.length > 0 ? messages[id][messages[id].length - 1]?.timestamp : ''}
                  </span>
                </div>
                <p className={typingStatus[id] ? 'typing-text' : ''}>
                  {getLastMessage(id)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Sidebar;