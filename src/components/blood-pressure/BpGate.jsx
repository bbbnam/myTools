// 혈압 기록은 주인 계정(서버의 ALLOWED_EMAIL)으로 구글 로그인해야 열린다.
import React, { useEffect, useState } from 'react';
import {
  buildOAuthUrl, clearTokens, getValidAccessToken, loadTokens, saveTokens,
} from '../../utils/googleAuth';
import './BpGate.css';

const MESSAGES = {
  checking: '로그인 상태를 확인하고 있어요.',
  login: '혈압 기록은 개인 기록이라 주인 계정으로 구글 로그인해야 열려요.',
  relogin: '로그인 방식이 바뀌었어요. 구글 로그인을 한 번 더 해 주세요.',
  denied: '이 구글 계정으로는 혈압 기록을 열 수 없어요.',
  error: '로그인 상태를 확인하지 못했어요. 잠시 뒤 다시 열어 주세요.',
};

export default function BpGate({ children }) {
  const [state, setState] = useState('checking');

  useEffect(() => {
    let cancelled = false;
    const finish = next => { if (!cancelled) setState(next); };

    async function check() {
      // 구글 로그인에서 돌아온 경우 토큰부터 저장한다(주소 정리는 혈압 화면이 함)
      const params = new URLSearchParams(window.location.search);
      const accessToken = params.get('access_token');
      if (accessToken) {
        saveTokens({
          access_token: accessToken,
          refresh_token: params.get('refresh_token'),
          expires_in: params.get('expires_in'),
        });
      }
      if (!loadTokens()) return finish('login');

      let token;
      try {
        token = await getValidAccessToken();
      } catch {
        return finish('login');
      }

      try {
        const res = await fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) return finish('ok');
        const { reason } = await res.json().catch(() => ({}));
        if (res.status === 401) return finish('login');
        if (reason === 'NO_EMAIL') return finish('relogin');
        if (reason === 'NOT_OWNER') return finish('denied');
        return finish('error');
      } catch {
        return finish('error');
      }
    }

    check();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    // 주인이 아니면 주소창에 남은 토큰을 지운다
    if (state !== 'checking' && state !== 'ok' && window.location.search) {
      window.history.replaceState({}, '', '/bp');
    }
  }, [state]);

  if (state === 'ok') return children;

  const signOut = () => {
    clearTokens();
    setState('login');
  };

  return (
    <div className="bp-gate">
      <h1 className="bp-gate__title">🔒 혈압 기록</h1>
      <p className="bp-gate__text" role="status">{MESSAGES[state]}</p>
      {(state === 'login' || state === 'relogin') && (
        <button type="button" className="bp-gate__btn"
          onClick={() => { window.location.href = buildOAuthUrl(); }}>
          구글로 로그인
        </button>
      )}
      {state === 'denied' && (
        <button type="button" className="bp-gate__btn" onClick={signOut}>
          다른 계정으로 로그인
        </button>
      )}
    </div>
  );
}
