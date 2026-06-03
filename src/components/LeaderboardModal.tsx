import { useState, useEffect } from 'react'
import { avatarColor } from '../utils/avatar'
import { LeaderboardEntry, PlayerStatsResponse, DistributionKey } from '../types'
import { useAuthContext } from '../contexts/AuthContext'
import { useLeaderboard } from '../hooks/useLeaderboard'
import { api } from '../lib/api'
import { Modal } from './Modal'

const MIN_GAMES = 5
const DIST_KEYS: DistributionKey[] = ['1', '2', '3', '4', '5', '6', 'X']

interface LeaderboardModalProps {
  isOpen: boolean
  onClose: () => void
}

export function LeaderboardModal({ isOpen, onClose }: LeaderboardModalProps) {
  const { user } = useAuthContext()
  const { entries, currentUser, isHidden, loading, toggling, toggleVisibility } = useLeaderboard()
  const [selectedUid, setSelectedUid] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) setSelectedUid(null)
  }, [isOpen])

  if (!isOpen) return null

  const currentUserInTop = currentUser
    ? entries.some((e) => e.uid === currentUser.uid)
    : false
  const showCurrentUserBelow = currentUser && !currentUserInTop
  const isUnqualified = currentUser ? currentUser.played < MIN_GAMES : false

  if (selectedUid) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-md">
        <PlayerStatsView uid={selectedUid} onBack={() => setSelectedUid(null)} />
      </Modal>
    )
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-md">
      <h2 className="text-xl font-bold mb-1 text-center">🏆 Leaderboard</h2>
      <p className="text-gray-500 text-xs text-center mb-4">Minimum {MIN_GAMES} games played</p>

      {loading ? (
        <p className="text-gray-400 text-center py-8">Loading...</p>
      ) : entries.length === 0 && !showCurrentUserBelow ? (
        <p className="text-gray-400 text-center py-8">No qualifying players yet</p>
      ) : (
        <div className="overflow-y-auto -mx-2 px-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-700">
                <th className="pb-2 text-left w-8">#</th>
                <th className="pb-2 text-left">Player</th>
                <th className="pb-2 text-right">Win %</th>
                <th className="pb-2 text-right">Avg</th>
                <th className="pb-2 text-right">Streak</th>
                <th className="pb-2 text-right">Played</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <LeaderboardRow
                  key={entry.uid}
                  entry={entry}
                  isCurrentUser={entry.uid === user?.uid}
                  dimmed={false}
                  hidden={false}
                  onSelect={setSelectedUid}
                />
              ))}

              {showCurrentUserBelow && (
                <>
                  <tr>
                    <td colSpan={6} className="py-2 text-center text-gray-600 text-xs tracking-widest">
                      ···
                    </td>
                  </tr>
                  <LeaderboardRow
                    entry={currentUser}
                    isCurrentUser
                    dimmed={isUnqualified}
                    hidden={isHidden}
                    onSelect={setSelectedUid}
                  />
                </>
              )}
            </tbody>
          </table>

          {showCurrentUserBelow && isUnqualified && (
            <p className="text-gray-500 text-xs text-center mt-2">
              Play {MIN_GAMES - currentUser.played} more game{MIN_GAMES - currentUser.played !== 1 ? 's' : ''} to qualify
            </p>
          )}
        </div>
      )}

      {user && (
        <div className="mt-4 pt-3 border-t border-gray-700 flex items-center justify-center">
          <button
            onClick={toggleVisibility}
            disabled={toggling}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors disabled:opacity-50"
          >
            <span className={`inline-block w-8 h-5 rounded-full relative transition-colors ${isHidden ? 'bg-gray-600' : 'bg-indigo-500'}`}>
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${isHidden ? 'left-0.5' : 'left-3.5'}`} />
            </span>
            <span>{isHidden ? 'Hidden from leaderboard' : 'Visible on leaderboard'}</span>
          </button>
        </div>
      )}
    </Modal>
  )
}

function LeaderboardRow({
  entry,
  isCurrentUser,
  dimmed,
  hidden,
  onSelect,
}: {
  entry: LeaderboardEntry
  isCurrentUser: boolean
  dimmed: boolean
  hidden: boolean
  onSelect: (uid: string) => void
}) {
  const rankDisplay = dimmed
    ? '—'
    : entry.rank === 1
      ? '🥇'
      : entry.rank === 2
        ? '🥈'
        : entry.rank === 3
          ? '🥉'
          : `${entry.rank}`

  return (
    <tr
      onClick={() => onSelect(entry.uid)}
      role="button"
      tabIndex={0}
      aria-label={`View ${entry.displayName}'s stats`}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(entry.uid)}
      className={`border-b border-gray-700/50 cursor-pointer transition-colors hover:bg-gray-700/40 focus:outline-none focus:bg-gray-700/40 ${
        isCurrentUser ? 'bg-indigo-900/30' : ''
      } ${dimmed ? 'opacity-50' : ''}`}
    >
      <td className="py-2 text-left">{rankDisplay}</td>
      <td className="py-2">
        <div className="flex items-center gap-2">
          {entry.photoURL ? (
            <img
              src={entry.photoURL}
              alt=""
              className="w-6 h-6 rounded-full shrink-0 object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className={`w-6 h-6 rounded-full ${avatarColor(entry.displayName)} flex items-center justify-center text-xs font-bold shrink-0`}>
              {entry.displayName[0] ?? '?'}
            </span>
          )}
          <span className={`truncate ${isCurrentUser ? 'font-semibold text-white' : 'text-gray-300'}`}>
            {entry.displayName}
          </span>
          {hidden && (
            <span className="text-xs text-gray-500 ml-1 shrink-0">👻</span>
          )}
        </div>
      </td>
      <td className="py-2 text-right font-mono text-gray-300">{entry.winPct.toFixed(0)}%</td>
      <td className="py-2 text-right font-mono text-gray-300">{entry.avgGuesses.toFixed(1)}</td>
      <td className="py-2 text-right font-mono text-gray-300">{entry.maxStreak}</td>
      <td className="py-2 text-right font-mono text-gray-300">{entry.played}</td>
    </tr>
  )
}

function PlayerStatsView({ uid, onBack }: { uid: string; onBack: () => void }) {
  const { user } = useAuthContext()
  const [data, setData] = useState<PlayerStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(false)
    setData(null)
    const request = user
      ? api.get<PlayerStatsResponse>(`/api/leaderboard/${uid}/stats`)
      : api.getPublic<PlayerStatsResponse>(`/api/leaderboard/${uid}/stats`)
    request
      .then(setData)
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [uid, user])

  const rankDisplay =
    !data || data.rank === 0
      ? null
      : data.rank === 1
        ? '🥇 #1'
        : data.rank === 2
          ? '🥈 #2'
          : data.rank === 3
            ? '🥉 #3'
            : `#${data.rank}`

  return (
    <div className="flex flex-col overflow-hidden">
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors mb-4 self-start"
        aria-label="Back to leaderboard"
      >
        ← Back
      </button>

      {loading ? (
        <div className="py-8 text-center text-gray-400">Loading...</div>
      ) : error || !data ? (
        <div className="py-8 text-center text-gray-400">Could not load stats.</div>
      ) : (
        <div className="overflow-y-auto">
          {/* Player header */}
          <div className="flex flex-col items-center gap-2 mb-5">
            {data.photoURL ? (
              <img
                src={data.photoURL}
                alt=""
                className="w-14 h-14 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className={`w-14 h-14 rounded-full ${avatarColor(data.displayName)} flex items-center justify-center text-2xl font-bold`}>
                {data.displayName[0] ?? '?'}
              </span>
            )}
            <div className="text-center">
              <p className="font-bold text-white text-lg leading-tight">{data.displayName}</p>
              {rankDisplay && (
                <p className="text-gray-400 text-sm mt-0.5">{rankDisplay}</p>
              )}
            </div>
          </div>

          {/* Stat tiles */}
          <div className="grid grid-cols-4 gap-2 mb-6 text-center">
            {([
              { label: 'Played', value: data.played },
              { label: 'Win %', value: `${Math.round(data.winPct)}%` },
              { label: 'Streak', value: data.currentStreak },
              { label: 'Max Streak', value: data.maxStreak },
            ] as { label: string; value: string | number }[]).map(({ label, value }) => (
              <div key={label}>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-gray-400 text-xs leading-tight">{label}</p>
              </div>
            ))}
          </div>

          {/* Guess distribution */}
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Guess Distribution
          </h3>
          <div className="space-y-1.5">
            {(() => {
              const maxVal = Math.max(...DIST_KEYS.map((k) => data.guessDistribution[k] ?? 0), 1)
              return DIST_KEYS.map((k) => {
                const val = data.guessDistribution[k] ?? 0
                const barWidth = val === 0 ? '1.75rem' : `${Math.max((val / maxVal) * 100, 10)}%`
                return (
                  <div key={k} className="flex items-center gap-2 text-sm">
                    <span className="w-3 text-center text-gray-400 shrink-0">{k}</span>
                    <div className="flex-1">
                      <div
                        className={`h-6 rounded flex items-center justify-end pr-2 text-white text-xs font-bold transition-[width] ${
                          'bg-gray-600'
                        }`}
                        style={{ width: barWidth }}
                      >
                        {val}
                      </div>
                    </div>
                  </div>
                )
              })
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
