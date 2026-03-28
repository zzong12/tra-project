'use client';

import { useState, useCallback } from 'react';
import type { PipelineEvent } from '@/lib/agents/pipeline';
import type { AgentAData, AgentBData, AgentCData } from '@/lib/agents/types';

export type Phase = 'idle' | 'wait' | 'agent-a' | 'quant' | 'agent-b' | 'agent-c' | 'agent-d' | 'done' | 'error';

export interface PredictState {
  phase: Phase;
  resultId: string | null;
  agentAData: AgentAData | null;
  agentBData: AgentBData | null;
  agentCData: AgentCData | null;
  prediction: PipelineEvent['prediction'] | null;
  poster: PipelineEvent['poster'] | null;
  funFallback: boolean;
  dataVersion: string;
  dataSyncedAt: string;
  waitMessage: string;
  error: string;
}

const initialState: PredictState = {
  phase: 'idle',
  resultId: null,
  agentAData: null,
  agentBData: null,
  agentCData: null,
  prediction: null,
  poster: null,
  funFallback: false,
  dataVersion: '',
  dataSyncedAt: '',
  waitMessage: '',
  error: '',
};

export function usePredict() {
  const [state, setState] = useState<PredictState>(initialState);
  const [isLoading, setIsLoading] = useState(false);

  const reset = useCallback(() => {
    setState(initialState);
    setIsLoading(false);
  }, []);

  const loadResult = useCallback(async (id: string) => {
    setIsLoading(true);
    setState({ ...initialState, phase: 'agent-a' });

    try {
      const res = await fetch(`/api/result/${id}`);
      if (!res.ok) {
        const err = await res.json();
        setState(prev => ({ ...prev, phase: 'error', error: err.error || '加载失败' }));
        return;
      }

      const data = await res.json();
      setState({
        phase: 'done',
        resultId: data.id,
        agentAData: data.agentAData,
        agentBData: data.agentBData,
        agentCData: data.agentCData,
        prediction: data.prediction,
        poster: data.poster,
        funFallback: Boolean(data.funFallback),
        dataVersion: data.dataVersion || '',
        dataSyncedAt: data.dataSyncedAt || '',
        waitMessage: '',
        error: '',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '网络错误';
      setState(prev => ({ ...prev, phase: 'error', error: message }));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const startPrediction = useCallback(async (
    homeTeam: string,
    awayTeam: string,
    deviceId: string,
    isNeutral: boolean = true,
  ) => {
    setState(initialState);
    setIsLoading(true);

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ homeTeam, awayTeam, deviceId, isNeutral }),
      });

      if (!res.ok) {
        const err = await res.json();
        setState(prev => ({ ...prev, phase: 'error', error: err.error || '请求失败' }));
        setIsLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setState(prev => ({ ...prev, phase: 'error', error: '无法读取响应流' }));
        setIsLoading(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr) as PipelineEvent & {
              phase: string;
              data?: string;
              resultId?: string;
              funFallback?: boolean;
              dataVersion?: string;
              dataSyncedAt?: string | null;
            };

            switch (event.phase) {
              case 'wait':
                setState(prev => ({ ...prev, phase: 'wait', waitMessage: event.data || '' }));
                break;
              case 'agent-a':
                if (event.type === 'start') {
                  setState(prev => ({ ...prev, phase: 'agent-a' }));
                } else if (event.type === 'complete') {
                  setState(prev => ({
                    ...prev,
                    agentAData: event.agentAData || null,
                    dataVersion: event.dataVersion || prev.dataVersion,
                    dataSyncedAt: event.dataSyncedAt || prev.dataSyncedAt,
                  }));
                }
                break;
              case 'quant':
                if (event.type === 'complete') {
                  setState(prev => ({ ...prev, phase: 'quant', prediction: event.prediction || null }));
                }
                break;
              case 'agent-b':
                if (event.type === 'start') {
                  setState(prev => ({ ...prev, phase: 'agent-b' }));
                } else if (event.type === 'complete') {
                  setState(prev => ({
                    ...prev,
                    agentBData: event.agentBData || null,
                    funFallback: Boolean(event.funFallback ?? prev.funFallback),
                  }));
                }
                break;
              case 'agent-c':
                if (event.type === 'start') {
                  setState(prev => ({ ...prev, phase: 'agent-c' }));
                } else if (event.type === 'complete') {
                  setState(prev => ({
                    ...prev,
                    phase: 'agent-c',
                    agentCData: event.agentCData || null,
                    funFallback: Boolean(event.funFallback ?? prev.funFallback),
                  }));
                }
                break;
              case 'agent-d':
                if (event.type === 'start') {
                  setState(prev => ({ ...prev, phase: 'agent-d' }));
                } else if (event.type === 'complete') {
                  setState(prev => ({
                    ...prev,
                    phase: 'agent-d',
                    poster: event.poster || null,
                    funFallback: Boolean(event.funFallback ?? prev.funFallback),
                  }));
                }
                break;
              case 'done':
                setState(prev => ({
                  ...prev,
                  phase: 'done',
                  resultId: event.resultId || null,
                  prediction: event.prediction || prev.prediction,
                  poster: event.poster || prev.poster,
                  agentAData: event.agentAData || prev.agentAData,
                  agentBData: event.agentBData || prev.agentBData,
                  agentCData: event.agentCData || prev.agentCData,
                  funFallback: Boolean(event.funFallback ?? prev.funFallback),
                  dataVersion: event.dataVersion || prev.dataVersion,
                  dataSyncedAt: event.dataSyncedAt || prev.dataSyncedAt,
                }));
                break;
              case 'error':
                setState(prev => ({ ...prev, phase: 'error', error: event.data || '未知错误' }));
                break;
            }
          } catch { /* skip bad JSON */ }
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '网络错误';
      setState(prev => ({ ...prev, phase: 'error', error: message }));
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { state, isLoading, startPrediction, loadResult, reset };
}
