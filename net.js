// PeerJS (WebRTC) Room-Code networking for 2-device online play on GitHub Pages (zero backend server!).
(function () {
  const ROOM_PREFIX = 'elushan-arena-room-';

  class NetManager {
    constructor() {
      this.peer = null;
      this.conn = null;
      this.role = null; // 'host' | 'guest' | null
      this.roomCode = '';
      this.connected = false;
      this.handlers = {};
    }

    on(event, fn) {
      this.handlers[event] = fn;
    }

    emit(event, data) {
      if (this.handlers[event]) this.handlers[event](data);
    }

    isOnline() {
      return !!(this.connected && this.conn && this.conn.open);
    }

    generateCode() {
      return String(1000 + Math.floor(Math.random() * 9000));
    }

    disconnect() {
      this.connected = false;
      this.role = null;
      this.roomCode = '';
      try { if (this.conn) this.conn.close(); } catch {}
      try { if (this.peer) this.peer.destroy(); } catch {}
      this.conn = null;
      this.peer = null;
    }

    send(payload) {
      if (!this.conn || !this.conn.open) return false;
      try {
        this.conn.send(payload);
        return true;
      } catch {
        return false;
      }
    }

    bindConnection(conn) {
      this.conn = conn;
      conn.on('open', () => {
        this.connected = true;
        this.emit('connected', { role: this.role, code: this.roomCode });
      });
      conn.on('data', (data) => {
        this.emit('data', data);
      });
      conn.on('close', () => {
        const wasConnected = this.connected;
        this.connected = false;
        this.conn = null;
        if (wasConnected) this.emit('disconnected');
      });
      conn.on('error', () => {
        this.emit('error', { message: 'Koneksi terputus / Connection error.' });
      });
    }

    hostRoom(attempt = 0) {
      this.disconnect();
      if (typeof window.Peer === 'undefined') {
        this.emit('error', { message: 'Library online belum termuat. Cek koneksi internet!' });
        return;
      }
      const code = this.generateCode();
      this.role = 'host';
      this.roomCode = code;
      this.emit('status', { text: `Membuat room ${code}...`, code });

      const peer = new window.Peer(`${ROOM_PREFIX}${code}`, {
        debug: 0
      });
      this.peer = peer;

      peer.on('open', () => {
        this.emit('hosting', { code });
      });

      peer.on('connection', (conn) => {
        if (this.conn && this.conn.open) {
          conn.close();
          return;
        }
        this.bindConnection(conn);
      });

      peer.on('error', (err) => {
        if (err && err.type === 'unavailable-id' && attempt < 4) {
          this.hostRoom(attempt + 1);
          return;
        }
        this.emit('error', { message: `Gagal membuat room (${err?.type || 'error'}). Coba lagi!` });
      });
    }

    joinRoom(rawCode) {
      const code = String(rawCode || '').replace(/\D/g, '').slice(0, 4);
      if (code.length !== 4) {
        this.emit('error', { message: 'Masukkan 4 angka kode room!' });
        return;
      }
      this.disconnect();
      if (typeof window.Peer === 'undefined') {
        this.emit('error', { message: 'Library online belum termuat. Cek koneksi internet!' });
        return;
      }
      this.role = 'guest';
      this.roomCode = code;
      this.emit('status', { text: `Menghubungkan ke ${code}...`, code });

      const peer = new window.Peer(undefined, { debug: 0 });
      this.peer = peer;

      peer.on('open', () => {
        const conn = peer.connect(`${ROOM_PREFIX}${code}`, { reliable: true });
        this.bindConnection(conn);
        setTimeout(() => {
          if (!this.connected && this.role === 'guest' && this.roomCode === code) {
            this.emit('error', { message: `Room ${code} tidak ditemukan atau penuh.` });
          }
        }, 9000);
      });

      peer.on('error', (err) => {
        this.emit('error', { message: `Tidak bisa terhubung (${err?.type || 'error'}). Cek kode room!` });
      });
    }
  }

  window.netManager = new NetManager();
})();
