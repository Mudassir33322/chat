import React from 'react';
import { X, Camera, User, Info, Copy } from 'lucide-react';

export const ProfileModal = ({ 
  setShowProfileModal, profilePic, myId, setProfilePic, 
  displayName, setDisplayName, profileAbout, setProfileAbout, 
  copySuccess, setCopySuccess 
}) => {
  const handleCopy = () => {
    navigator.clipboard.writeText(myId);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={() => setShowProfileModal(false)}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Profile</h3>
          <button className="icon-btn" onClick={() => setShowProfileModal(false)}><X/></button>
        </div>
        <div className="modal-body">
          <div className="pic-edit">
            <img src={profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${myId}`} alt="P" />
            <label className="cam-btn">
              <Camera size={18}/>
              <input type="file" hidden accept="image/*" onChange={e => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => setProfilePic(reader.result);
                reader.readAsDataURL(file);
              }}/>
            </label>
          </div>
          <div className="input-box">
            <label><User size={14}/> Your Name</label>
            <input value={displayName} onChange={e => setDisplayName(e.target.value)}/>
          </div>
          <div className="input-box">
            <label><Info size={14}/> About</label>
            <input value={profileAbout} onChange={e => setProfileAbout(e.target.value)}/>
          </div>
          <div className="id-strip" onClick={handleCopy}>
            <code>ID: {myId}</code>
            {copySuccess ? <span className="copied-text">Copied!</span> : <Copy size={14}/>}
          </div>
        </div>
      </div>
    </div>
  );
};
