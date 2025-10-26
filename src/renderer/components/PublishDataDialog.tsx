/**
 * 发布数据录入对话框
 */

import React, { useState } from 'react';
import { api } from '../api';
import { DiagnosisDialog } from './DiagnosisDialog';

interface PublishDataDialogProps {
  isOpen: boolean;
  articleId: number;
  articleTitle: string;
  onClose: () => void;
  onSuccess?: () => void;
}

interface DataSnapshot {
  impressions: number;
  views: number;
  click_rate: number;
  likes: number;
  comments: number;
  favorites: number;
  new_followers: number;
  shares: number;
  avg_watch_time: number;
}

export function PublishDataDialog({
  isOpen,
  articleId,
  articleTitle,
  onClose,
  onSuccess,
}: PublishDataDialogProps) {
  const [platform, setPlatform] = useState('');
  const [publishTime, setPublishTime] = useState('');
  const [dataType, setDataType] = useState<'24h' | 'latest'>('24h');

  const [data24h, setData24h] = useState<DataSnapshot>({
    impressions: 0,
    views: 0,
    click_rate: 0,
    likes: 0,
    comments: 0,
    favorites: 0,
    new_followers: 0,
    shares: 0,
    avg_watch_time: 0,
  });

  const [dataLatest, setDataLatest] = useState<DataSnapshot>({
    impressions: 0,
    views: 0,
    click_rate: 0,
    likes: 0,
    comments: 0,
    favorites: 0,
    new_followers: 0,
    shares: 0,
    avg_watch_time: 0,
  });

  const [latestUpdateTime, setLatestUpdateTime] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showDiagnosis, setShowDiagnosis] = useState(false);

  // 处理批量粘贴数据
  const handleBatchPaste = (e: React.ClipboardEvent, type: '24h' | 'latest') => {
    const pastedText = e.clipboardData.getData('text');
    const lines = pastedText.split('\n').map(line => line.trim()).filter(line => line);

    // 数据顺序：曝光、观看、封面点击率、点赞、评论、收藏、涨粉、分享、人均观看时长、弹幕
    if (lines.length >= 9) {
      e.preventDefault();

      const parseNumber = (str: string): number => {
        // 移除百分号
        str = str.replace('%', '');
        // 移除时间单位（s）
        str = str.replace(/s$/i, '');
        const num = parseFloat(str);
        return isNaN(num) ? 0 : num;
      };

      const newData: DataSnapshot = {
        impressions: parseNumber(lines[0]),        // 曝光
        views: parseNumber(lines[1]),              // 观看
        click_rate: parseNumber(lines[2]),         // 封面点击率
        likes: parseNumber(lines[3]),              // 点赞
        comments: parseNumber(lines[4]),           // 评论
        favorites: parseNumber(lines[5]),          // 收藏
        new_followers: parseNumber(lines[6]),      // 涨粉
        shares: parseNumber(lines[7]),             // 分享
        avg_watch_time: parseNumber(lines[8]),     // 人均观看时长
      };

      if (type === '24h') {
        setData24h(newData);
      } else {
        setDataLatest(newData);
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!platform || !publishTime) {
      alert('请填写发布平台和发布时间');
      return;
    }

    setIsSaving(true);

    try {
      // 保存24小时数据
      await api.publishData.create({
        article_id: articleId,
        platform,
        publish_time: publishTime,
        data_snapshot: JSON.stringify(data24h),
        is_24h_data: true,
      });

      // 保存最新数据（如果与24小时数据不同）
      if (latestUpdateTime) {
        await api.publishData.create({
          article_id: articleId,
          platform,
          publish_time: publishTime,
          data_snapshot: JSON.stringify(dataLatest),
          snapshot_time: latestUpdateTime,
          is_24h_data: false,
        });
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('保存发布数据失败:', error);
      alert('保存失败: ' + (error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const updateData = (type: '24h' | 'latest', field: keyof DataSnapshot, value: string) => {
    // 允许空字符串，用户可以删除0
    let numValue: number;
    if (value === '') {
      numValue = 0;
    } else if (field === 'click_rate' || field === 'avg_watch_time') {
      numValue = parseFloat(value);
      if (isNaN(numValue)) numValue = 0;
    } else {
      numValue = parseInt(value);
      if (isNaN(numValue)) numValue = 0;
    }

    if (type === '24h') {
      setData24h({ ...data24h, [field]: numValue });
    } else {
      setDataLatest({ ...dataLatest, [field]: numValue });
    }
  };

  const renderDataInputs = (type: '24h' | 'latest') => {
    const data = type === '24h' ? data24h : dataLatest;
    const setData = type === '24h'
      ? (field: keyof DataSnapshot, value: string) => updateData('24h', field, value)
      : (field: keyof DataSnapshot, value: string) => updateData('latest', field, value);

    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            曝光量 <span style={{ fontSize: '11px', color: '#666' }}>（支持批量粘贴）</span>
          </label>
          <input
            type="number"
            value={data.impressions || ''}
            onChange={(e) => setData('impressions', e.target.value)}
            onPaste={(e) => handleBatchPaste(e, type)}
            onFocus={(e) => e.target.select()}
            placeholder="可粘贴多行数据"
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            观看数
          </label>
          <input
            type="number"
            value={data.views || ''}
            onChange={(e) => setData('views', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            封面点击率 (%)
          </label>
          <input
            type="number"
            step="0.01"
            value={data.click_rate || ''}
            onChange={(e) => setData('click_rate', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            点赞数
          </label>
          <input
            type="number"
            value={data.likes || ''}
            onChange={(e) => setData('likes', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            评论数
          </label>
          <input
            type="number"
            value={data.comments || ''}
            onChange={(e) => setData('comments', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            收藏数
          </label>
          <input
            type="number"
            value={data.favorites || ''}
            onChange={(e) => setData('favorites', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            涨粉数
          </label>
          <input
            type="number"
            value={data.new_followers || ''}
            onChange={(e) => setData('new_followers', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            分享数
          </label>
          <input
            type="number"
            value={data.shares || ''}
            onChange={(e) => setData('shares', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px' }}>
            人均观看时长 (秒)
          </label>
          <input
            type="number"
            step="0.1"
            value={data.avg_watch_time || ''}
            onChange={(e) => setData('avg_watch_time', e.target.value)}
            onFocus={(e) => e.target.select()}
            style={{
              width: '100%',
              padding: '6px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onMouseDown={onClose}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '8px',
          padding: '24px',
          width: '700px',
          maxHeight: '90vh',
          overflow: 'auto',
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>
          📊 发布数据跟踪
        </h2>

        <div
          style={{
            background: '#f6f8fa',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '20px',
            fontSize: '14px',
          }}
        >
          <strong>文章:</strong> {articleTitle.substring(0, 50)}...
        </div>

        <form onSubmit={handleSubmit}>
          {/* 基本信息 */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                  发布平台 *
                </label>
                <select
                  required
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    fontSize: '14px',
                    border: '1px solid #d0d7de',
                    borderRadius: '6px',
                  }}
                >
                  <option value="">请选择</option>
                  <option value="微信公众号">微信公众号</option>
                  <option value="知乎">知乎</option>
                  <option value="小红书">小红书</option>
                  <option value="今日头条">今日头条</option>
                  <option value="B站">B站</option>
                  <option value="抖音">抖音</option>
                  <option value="自定义">自定义</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                  发布时间 *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={publishTime}
                  onChange={(e) => setPublishTime(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    fontSize: '14px',
                    border: '1px solid #d0d7de',
                    borderRadius: '6px',
                  }}
                />
              </div>
            </div>
          </div>

          {/* 24小时数据 */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '15px', marginBottom: '12px', color: '#0969da' }}>
              📈 24小时数据
            </h3>
            {renderDataInputs('24h')}
          </div>

          {/* 最新数据（可选） */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '15px', marginBottom: '12px', color: '#1a7f37' }}>
              📊 最新数据（可选）
            </h3>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                更新时间
              </label>
              <input
                type="datetime-local"
                value={latestUpdateTime}
                onChange={(e) => setLatestUpdateTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                }}
              />
            </div>
            {latestUpdateTime && renderDataInputs('latest')}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '8px',
              marginTop: '24px',
            }}
          >
            <button
              type="button"
              onClick={() => setShowDiagnosis(true)}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: '1px solid #0969da',
                borderRadius: '6px',
                background: 'white',
                color: '#0969da',
                cursor: 'pointer',
              }}
            >
              🤖 AI诊断
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                  background: 'white',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                }}
              >
                取消
              </button>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  border: 'none',
                  borderRadius: '6px',
                  background: isSaving ? '#6c757d' : '#2da44e',
                  color: 'white',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                }}
              >
                {isSaving ? '保存中...' : '保存数据'}
              </button>
            </div>
          </div>
        </form>

        {/* AI诊断对话框 */}
        <DiagnosisDialog
          isOpen={showDiagnosis}
          articleId={articleId}
          articleTitle={articleTitle}
          onClose={() => setShowDiagnosis(false)}
        />
      </div>
    </div>
  );
}
