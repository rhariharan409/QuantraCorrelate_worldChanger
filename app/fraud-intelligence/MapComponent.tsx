'use client';

import React, { useState } from 'react';
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup,
} from 'react-simple-maps';

const geoUrl = '/world-110m.json';

interface MapComponentProps {
  events: any[];
  moneyFlows: any[];
  onSelectPopup: (event: any) => void;
  filterCountry: string;
  setFilterCountry: (country: string) => void;
}

export default function MapComponent({
  events,
  moneyFlows,
  onSelectPopup,
  filterCountry,
  setFilterCountry,
}: MapComponentProps) {
  const [hoveredGeo, setHoveredGeo] = useState<any>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Calculate country aggregated stats on hover
  const getCountryStats = (countryName: string) => {
    const matching = events.filter((e) => e.country.toLowerCase() === countryName.toLowerCase());
    const total = matching.length;
    const blocked = matching.filter((e) => e.decision === 'block').length;
    const stepUp = matching.filter((e) => e.decision === 'step_up').length;
    const allowed = matching.filter((e) => e.decision === 'allow').length;
    const protectedCash = matching
      .filter((e) => e.decision === 'block')
      .reduce((acc, e) => acc + e.transaction_amount, 0);

    return {
      total,
      blocked,
      stepUp,
      allowed,
      protectedCash,
    };
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-transparent">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{
          scale: 120,
        }}
        width={900}
        height={450}
        style={{ width: '100%', height: '100%' }}
      >
        <ZoomableGroup zoom={1} maxZoom={8}>
          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const countryName = geo.properties.name;
                const isSelected = filterCountry.toLowerCase() === countryName.toLowerCase();
                const stats = getCountryStats(countryName);

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    onMouseEnter={(evt) => {
                      setHoveredGeo({ name: countryName, stats });
                      setTooltipPos({ x: evt.clientX, y: evt.clientY });
                    }}
                    onMouseMove={(evt) => {
                      setTooltipPos({ x: evt.clientX, y: evt.clientY });
                    }}
                    onMouseLeave={() => {
                      setHoveredGeo(null);
                    }}
                    onClick={() => {
                      setFilterCountry(isSelected ? '' : countryName);
                    }}
                    style={{
                      default: {
                        fill: isSelected ? '#00C896' : '#3A404B',
                        stroke: 'rgba(255, 255, 255, 0.08)',
                        strokeWidth: 0.5,
                        outline: 'none',
                        transition: 'fill 200ms ease',
                      },
                      hover: {
                        fill: '#00B8A0',
                        stroke: 'rgba(255, 255, 255, 0.15)',
                        strokeWidth: 0.5,
                        outline: 'none',
                        cursor: 'pointer',
                      },
                      pressed: {
                        fill: '#00C896',
                        stroke: 'rgba(255, 255, 255, 0.15)',
                        strokeWidth: 0.5,
                        outline: 'none',
                      },
                    }}
                  />
                );
              })
            }
          </Geographies>

          {/* Money Flow curved links */}
          {moneyFlows.map((flow, idx) => {
            return (
              <g key={`flow-group-${idx}`}>
                <Marker coordinates={[flow.start.lng, flow.start.lat]}>
                  <circle r={2} fill="#FF5C6C" />
                </Marker>
                <Marker coordinates={[flow.end.lng, flow.end.lat]}>
                  <circle r={2} fill="#3DD6D0" />
                </Marker>
              </g>
            );
          })}

          {/* Threat Markers */}
          {events.map((e: any) => {
            const markerColor =
              e.decision === 'allow'
                ? '#00C896'
                : e.decision === 'block'
                ? '#FF5C6C'
                : '#F5A623';

            // Size based on transaction amount
            const size = Math.max(4, Math.min(12, 3 + (e.transaction_amount / 25000) * 8));
            // Glow intensity matches risk score
            const glowOpacity = Math.max(0.1, e.risk_score / 100);

            return (
              <Marker key={`marker-${e.transaction_id}`} coordinates={[e.longitude, e.latitude]}>
                {/* Glowing ring */}
                <circle
                  r={size + 4}
                  fill={markerColor}
                  fillOpacity={glowOpacity * 0.3}
                  className="animate-pulse"
                />
                <circle
                  r={size}
                  fill={markerColor}
                  stroke="#FFFFFF"
                  strokeWidth={1}
                  className="cursor-pointer"
                  onClick={() => onSelectPopup(e)}
                />
              </Marker>
            );
          })}
        </ZoomableGroup>
      </ComposableMap>

      {/* Geographically accurate hover statistics tooltip */}
      {hoveredGeo && (
        <div
          className="fixed bg-[#2B313B]/95 border border-white/10 p-3 rounded-2xl shadow-2xl text-xs space-y-1.5 z-55 pointer-events-none text-white backdrop-blur-md"
          style={{
            left: `${tooltipPos.x + 15}px`,
            top: `${tooltipPos.y + 15}px`,
          }}
        >
          <p className="font-bold text-white border-b border-white/10 pb-1">
            {hoveredGeo.name}
          </p>
          <div className="space-y-0.5 text-slate-350">
            <p>
              <span className="text-slate-400">Transactions:</span>{' '}
              <span className="font-semibold font-mono">{hoveredGeo.stats.total}</span>
            </p>
            <p>
              <span className="text-[#FF5C6C]">Blocked:</span>{' '}
              <span className="font-semibold font-mono">{hoveredGeo.stats.blocked}</span>
            </p>
            <p>
              <span className="text-[#F5A623]">Step-up:</span>{' '}
              <span className="font-semibold font-mono">{hoveredGeo.stats.stepUp}</span>
            </p>
            <p>
              <span className="text-[#00C896]">Allowed:</span>{' '}
              <span className="font-semibold font-mono">{hoveredGeo.stats.allowed}</span>
            </p>
            <p>
              <span className="text-emerald-400">Money Protected:</span>{' '}
              <span className="font-semibold font-mono">
                ${hoveredGeo.stats.protectedCash.toLocaleString()}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
