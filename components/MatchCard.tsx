
import React from 'react';
import { MatchData } from '../types';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MatchCardProps {
  match: MatchData;
}

const MatchCard: React.FC<MatchCardProps> = ({ match }) => {
  const isWin = match.result === 'W';
  const isLoss = match.result === 'L';

  return (
    <div className="glass-card p-4 rounded-xl flex items-center justify-between border-l-4 border-l-emerald-500/0 hover:border-l-emerald-500 transition-all">
      <div className="flex flex-col">
        <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold">{match.date}</span>
        <span className="text-lg font-bold text-zinc-100 mt-1">对阵 {match.opponent}</span>
      </div>
      
      <div className="flex items-center gap-6">
        <div className="text-center">
          <p className="text-xs text-zinc-500 uppercase">比分</p>
          <p className={`font-bold ${isWin ? 'text-emerald-400' : isLoss ? 'text-rose-400' : 'text-amber-400'}`}>
            {match.score}
          </p>
        </div>
        
        <div className="text-right">
          <p className="text-xs text-zinc-500 uppercase">xG 指数</p>
          <div className="flex items-center gap-1">
            <span className="text-xl font-bold text-zinc-100">{match.xg.toFixed(2)}</span>
            {match.xg > 1.5 ? (
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            ) : match.xg < 0.8 ? (
              <TrendingDown className="w-4 h-4 text-rose-500" />
            ) : (
              <Minus className="w-4 h-4 text-zinc-500" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MatchCard;
