import { useMemo } from 'react';
import { CATEGORY_LABEL, evaluateAchievements, type Category } from '../achievements/definitions';
import { fmt, useStats, useTitle } from '../ui/hooks';
import { Seal } from '../ui/Seal';

const ORDER: Category[] = ['milestone', 'completion', 'character', 'era', 'habit', 'secret'];

export function TrophiesPage() {
  useTitle('Trophies');
  const stats = useStats();
  const results = useMemo(() => evaluateAchievements(stats), [stats]);
  const unlocked = results.filter((r) => r.unlocked).length;

  return (
    <>
      <h1 className="page-title">Trophies</h1>
      <p className="lede">
        {unlocked} of {results.length} unlocked · Bulk-marked issues count towards totals but not towards streaks or binges
      </p>
      {ORDER.map((cat) => {
        const list = results.filter((r) => r.def.category === cat);
        return (
          <section key={cat}>
            <h2 className="panel-title">
              {CATEGORY_LABEL[cat]}
              <small>
                {list.filter((r) => r.unlocked).length} / {list.length}
              </small>
            </h2>
            <div className="seals">
              {list.map(({ def, current, target, unlocked: on }) => {
                const secret = def.hidden && !on;
                return (
                  <div className={`seal${on ? '' : ' locked'}`} key={def.id}>
                    <Seal shape={def.shape} category={def.category} mark={def.mark} locked={!on} />
                    <h3>{secret ? '???' : def.name}</h3>
                    <p>{secret ? 'Secret trophy' : def.description}</p>
                    {!on && !secret && target > 1 && (
                      <>
                        <div className="meter" aria-hidden="true">
                          <i style={{ '--p': `${Math.round((current / target) * 100)}%` } as React.CSSProperties} />
                        </div>
                        <div className="count">
                          {fmt(current)} / {fmt(target)}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
