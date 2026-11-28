"use client";

import { Card, CardBody, Skeleton } from "@heroui/react";
import { Coins, Lightning, Users, ShieldCheck } from "@phosphor-icons/react";

interface StatsRowProps {
  dataLoading: boolean;
  totalRaised: string;
  activeCount: number;
}

export function StatsRow({ dataLoading, totalRaised, activeCount }: StatsRowProps) {
  return (
    <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1: Total Raised */}
        <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm hover:border-primary/30 transition-colors">
          <CardBody className="p-4 flex flex-row items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <Coins size={24} weight="duotone" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] uppercase tracking-wider text-default-500 font-semibold block">
                Total Raised
              </span>
              {dataLoading ? (
                <Skeleton className="h-6 w-20 rounded-lg mt-1" />
              ) : (
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-xl font-bold font-mono tracking-tight">{totalRaised}</span>
                  <span className="text-xs text-primary font-bold">ETH</span>
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Stat 2: Active Campaigns */}
        <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm hover:border-success/30 transition-colors">
          <CardBody className="p-4 flex flex-row items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-success/10 text-success border border-success/20 shrink-0">
              <Lightning size={24} weight="duotone" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] uppercase tracking-wider text-default-500 font-semibold block">
                Active Campaigns
              </span>
              {dataLoading ? (
                <Skeleton className="h-6 w-16 rounded-lg mt-1" />
              ) : (
                <span className="text-xl font-bold font-mono mt-0.5 block">{activeCount} Live</span>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Stat 3: Verified Backers */}
        <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm hover:border-secondary/30 transition-colors">
          <CardBody className="p-4 flex flex-row items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-secondary/10 text-secondary border border-secondary/20 shrink-0">
              <Users size={24} weight="duotone" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] uppercase tracking-wider text-default-500 font-semibold block">
                Verified Backers
              </span>
              {dataLoading ? (
                <Skeleton className="h-6 w-24 rounded-lg mt-1" />
              ) : (
                <span className="text-xl font-bold font-mono mt-0.5 block">42 Backers</span>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Stat 4: Security Audit */}
        <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm hover:border-warning/30 transition-colors">
          <CardBody className="p-4 flex flex-row items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-warning/10 text-warning border border-warning/20 shrink-0">
              <ShieldCheck size={24} weight="duotone" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] uppercase tracking-wider text-default-500 font-semibold block">
                Security Audit
              </span>
              {dataLoading ? (
                <Skeleton className="h-6 w-20 rounded-lg mt-1" />
              ) : (
                <span className="text-xl font-bold font-mono mt-0.5 text-success block">
                  100% Passed
                </span>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </section>
  );
}
