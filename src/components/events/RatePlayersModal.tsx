'use client';
import { useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Star, X, Trophy, Calendar, MapPin } from 'lucide-react';
import { SKILL_LABELS, SKILL_STYLES, SKILL_LEVELS, STAR_LABELS, SPORT_LABELS } from '@/lib/constants';

export interface RateablePlayer {
  _id: string;
  name: string;
  avatar?: string;
  skillLevel?: string;
}

export interface MatchRatingInfo {
  bookingId: string;
  sport: string;
  title?: string;
  venueName?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
}

interface RatePlayersModalProps {
  match: MatchRatingInfo;
  players: RateablePlayer[];
  currentUserId: string;
  onClose: () => void;
  onComplete?: () => void;
}

export default function RatePlayersModal({
  match,
  players,
  currentUserId,
  onClose,
  onComplete,
}: RatePlayersModalProps) {
  const toRate = players.filter((p) => p._id !== currentUserId);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [perceivedSkills, setPerceivedSkills] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const rated = toRate.filter((p) => scores[p._id]);
    if (rated.length === 0) {
      toast.error('Please rate at least one teammate with stars');
      return;
    }

    setSubmitting(true);
    try {
      await Promise.all(
        rated.map((p) =>
          api.post(`/users/rate/${p._id}`, {
            bookingId: match.bookingId,
            score: scores[p._id],
            comment: comments[p._id] || '',
            sport: match.sport,
            perceivedSkill: perceivedSkills[p._id] || p.skillLevel,
          })
        )
      );
      toast.success('Thanks! Your ratings help the community.');
      onComplete?.();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit ratings');
    } finally {
      setSubmitting(false);
    }
  };

  const matchDate = match.date
    ? new Date(match.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
    : '';

  return (
    <div
      className="rate-modal-overlay"
      onClick={onClose}
    >
      <div className="rate-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="rate-modal-header">
          <div>
            <div className="rate-modal-badge">
              <Trophy size={16} /> Match ended — rate your teammates
            </div>
            <h2 className="font-display text-2xl font-black mt-2">How did they play?</h2>
            <p className="text-on-surface-variant text-sm font-medium mt-1">
              {match.title || `${SPORT_LABELS[match.sport] || match.sport} match`}
            </p>
            <div className="rate-modal-meta">
              {match.venueName && (
                <span><MapPin size={14} /> {match.venueName}</span>
              )}
              {matchDate && (
                <span><Calendar size={14} /> {matchDate}{match.startTime ? ` · ${match.startTime}` : ''}</span>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost" style={{ padding: '8px' }} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {toRate.length === 0 ? (
          <p className="text-on-surface-variant py-8 text-center">No teammates to rate for this match.</p>
        ) : (
          <div className="rate-player-list">
            {toRate.map((player) => {
              const skill = player.skillLevel || 'beginner';
              const style = SKILL_STYLES[skill] || SKILL_STYLES.beginner;
              const score = scores[player._id] || 0;

              return (
                <div key={player._id} className="rate-player-card">
                  <div className="rate-player-top">
                    <div className="rate-player-avatar">
                      {player.avatar ? (
                        <img src={player.avatar} alt="" />
                      ) : (
                        <span>{player.name?.charAt(0)}</span>
                      )}
                    </div>
                    <div className="rate-player-info">
                      <p className="font-black text-lg">{player.name}</p>
                      <span
                        className="rate-skill-badge"
                        style={{ background: style.bg, color: style.color }}
                      >
                        {SKILL_LABELS[skill] || 'Beginner'}
                      </span>
                    </div>
                  </div>

                  <p className="rate-stars-label">Star rating</p>
                  <div className="rate-stars-row">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="rate-star-btn"
                        onClick={() => setScores((s) => ({ ...s, [player._id]: n }))}
                        aria-label={`${n} stars`}
                      >
                        <Star
                          size={32}
                          fill={score >= n ? '#FFB800' : 'none'}
                          stroke={score >= n ? '#FFB800' : 'var(--text-muted)'}
                        />
                      </button>
                    ))}
                  </div>
                  {score > 0 && (
                    <p className="rate-star-hint">{STAR_LABELS[score]}</p>
                  )}

                  <p className="rate-stars-label" style={{ marginTop: '12px' }}>Skill level (how they played)</p>
                  <div className="rate-skill-chips">
                    {SKILL_LEVELS.map((level) => {
                      const ls = SKILL_STYLES[level];
                      const active = (perceivedSkills[player._id] || skill) === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          className={`rate-skill-chip ${active ? 'active' : ''}`}
                          style={active ? { background: ls.bg, color: ls.color, borderColor: ls.color } : {}}
                          onClick={() => setPerceivedSkills((s) => ({ ...s, [player._id]: level }))}
                        >
                          {SKILL_LABELS[level]}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    placeholder="Optional note (great teamwork, strong serve...)"
                    value={comments[player._id] || ''}
                    onChange={(e) => setComments((c) => ({ ...c, [player._id]: e.target.value }))}
                    className="rate-comment-input"
                  />
                </div>
              );
            })}
          </div>
        )}

        <div className="rate-modal-footer">
          <button type="button" className="btn btn-ghost font-bold" onClick={onClose}>
            Maybe later
          </button>
          <button
            type="button"
            className="btn btn-primary font-black px-8"
            onClick={handleSubmit}
            disabled={submitting || toRate.length === 0}
          >
            {submitting ? 'Submitting...' : 'Submit ratings'}
          </button>
        </div>
      </div>

      <style jsx>{`
        .rate-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 2000;
          background: rgba(0, 0, 0, 0.65);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          animation: fadeIn 0.2s ease;
        }
        .rate-modal-card {
          background: var(--bg-card);
          border-radius: var(--radius-xl);
          padding: 28px;
          max-width: 520px;
          width: 100%;
          border: 1px solid var(--border-default);
          max-height: 88vh;
          overflow-y: auto;
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.25);
          animation: slideUp 0.3s ease;
        }
        .rate-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
          gap: 16px;
        }
        .rate-modal-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          background: var(--color-primary-soft);
          color: var(--color-primary);
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .rate-modal-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 10px;
          font-size: 13px;
          font-weight: 600;
          color: var(--text-muted);
        }
        .rate-modal-meta span {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .rate-player-list {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .rate-player-card {
          padding: 20px;
          background: var(--bg-surface);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-default);
        }
        .rate-player-top {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 16px;
        }
        .rate-player-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--color-primary-soft);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          font-weight: 900;
          color: var(--color-primary);
        }
        .rate-player-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .rate-skill-badge {
          display: inline-block;
          margin-top: 4px;
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .rate-stars-label {
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
          margin-bottom: 8px;
        }
        .rate-stars-row {
          display: flex;
          gap: 6px;
        }
        .rate-star-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
          transition: transform 0.15s;
        }
        .rate-star-btn:hover {
          transform: scale(1.1);
        }
        .rate-star-hint {
          font-size: 13px;
          font-weight: 700;
          color: var(--color-primary);
          margin-top: 6px;
        }
        .rate-skill-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .rate-skill-chip {
          padding: 8px 14px;
          border-radius: 999px;
          border: 1px solid var(--border-default);
          background: var(--bg-card);
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.15s;
        }
        .rate-skill-chip.active {
          border-width: 2px;
        }
        .rate-comment-input {
          width: 100%;
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: var(--radius-md);
          border: 1px solid var(--border-default);
          background: var(--bg-card);
          font-family: inherit;
          font-size: 14px;
        }
        .rate-modal-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 24px;
          padding-top: 20px;
          border-top: 1px solid var(--border-default);
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
