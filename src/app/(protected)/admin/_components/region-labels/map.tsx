"use client";

import jsVectorMap from "jsvectormap";
import { useEffect, useRef } from "react";

import "@/js/kenya-counties";

type MapProps = {
  data: {
    county: string;
    tenantCount: number;
  }[];
};

export default function Map({ data = [] }: MapProps) {
  const mapRef = useRef<any>(null);

  useEffect(() => {
    // Create data object for map regions
    const regionData: { [key: string]: number } = {};
    data.forEach(item => {
      // Convert county name to map region ID format
      const regionId = item.county.toUpperCase().replace(/[^A-Z]/g, '_');
      regionData[regionId] = item.tenantCount;
    });

    // Initialize the map only if the element exists
    const mapElement = document.getElementById("kenyaMap");
    if (mapElement) {
      mapRef.current = new jsVectorMap({
        selector: "#kenyaMap",
        container: mapElement,
        map: "kenya_counties",
        zoomButtons: true,
        regionStyle: {
          initial: {
            fill: "#C8D0D8",
            stroke: "#ffffff",
            strokeWidth: 1,
          },
          hover: {
            fillOpacity: 1,
            fill: "#3056D3",
          },
        },
        regionLabelStyle: {
          initial: {
            fontWeight: "semibold",
            fill: "#333",
            fontSize: "10px",
          },
          hover: {
            cursor: "pointer",
            fill: "#fff",
          },
        },
        series: {
          regions: [{
            values: regionData,
            scale: ["#C8D0D8", "#E8F0FE", "#C7D3FF", "#9BA9FF", "#3056D3"],
            normalizeFunction: "polynomial"
          }]
        },
        onRegionTipShow: function(e: any, el: any, code: string) {
          const countyName = el.getAttribute('data-name') || code.replace(/_/g, ' ');
          const tenantCount = regionData[code] || 0;
          el.innerHTML = `${countyName}: ${tenantCount} tenants`;
        },
        labels: {
          regions: {
            render(code: string) {
              const countyName = code.replace(/_/g, ' ');
              return countyName.length > 8 ? countyName.substring(0, 8) + '...' : countyName;
            },
          },
        },
      });
    }

    // Cleanup function
    return () => {
      if (mapRef.current) {
        mapRef.current.destroy();
      }
    };
  }, [data]);

  return (
    <div className="h-[422px] w-full bg-white rounded-lg border p-4">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Tenant Distribution by County</h3>
        <p className="text-sm text-gray-600">Hover over counties to see tenant counts</p>
      </div>
      
      <div className="relative w-full h-80 bg-gray-50 rounded-lg overflow-hidden">
        <div id="kenyaMap" className="w-full h-full" />
      </div>
      
      {/* Legend */}
      <div className="mt-4 flex items-center justify-center space-x-4 text-xs">
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-gray-300 rounded"></div>
          <span>0 tenants</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-blue-100 rounded"></div>
          <span>1-2 tenants</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-blue-300 rounded"></div>
          <span>3-5 tenants</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-blue-500 rounded"></div>
          <span>6-10 tenants</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-blue-700 rounded"></div>
          <span>10+ tenants</span>
        </div>
      </div>
    </div>
  );
}
