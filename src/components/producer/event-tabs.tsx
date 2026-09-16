"use client";

import type { ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface EventTabItem {
  value: string;
  label: string;
}

/**
 * TabsList do shadcn é "inline-flex w-fit" sem overflow/wrap — com muitas abas (evento chegou a 7:
 * detalhes/estatísticas/ingressos/compradores/equipe/cupons/configurações) estoura a largura no
 * mobile. Em vez de scroll horizontal (rejeitado explicitamente), abaixo de sm vira um Select único
 * ligado ao mesmo estado — sem componente novo, sem overflow.
 */
export function EventTabs({
  tabs,
  value,
  onValueChange,
  children,
}: {
  tabs: EventTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={onValueChange}>
      <div className="mb-6 sm:hidden">
        <Select value={value} onValueChange={onValueChange}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tabs.map((tab) => (
              <SelectItem key={tab.value} value={tab.value}>
                {tab.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <TabsList className="mb-6 hidden sm:inline-flex">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}
