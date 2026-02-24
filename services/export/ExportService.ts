/**
 * 统一导出服务
 *
 * 提供一站式的导出功能：
 * - 记忆导出 (JSON/Markdown)
 * - 人格导出 (JSON/Markdown)
 * - 会话/日志导出
 * - 分享功能
 */

import * as FileSystem from 'expo-file-system/legacy';
import { Share } from 'react-native';
import {
  getWorkspaceUri,
  getCoreFileUri,
  getMemoryDirUri,
  CORE_FILES,
  formatDate,
  fileExists,
  readFile,
  listDailyLogs,
  readDailyLog,
} from '../workspace';
import { loadConfig } from '../ai';

// ==================== 类型定义 ====================

/**
 * 导出数据类型
 */
export type ExportDataType = 'memory' | 'personality' | 'conversations' | 'all';

/**
 * 导出格式
 */
export type ExportFormat = 'json' | 'markdown' | 'zip';

/**
 * 导出选项
 */
export interface ExportOptions {
  /** 导出类型 */
  type: ExportDataType;
  /** 导出格式 */
  format: ExportFormat;
  /** 是否包含记忆文件 */
  includeMemory?: boolean;
  /** 是否包含每日日志 */
  includeDailyLogs?: boolean;
  /** 日期范围：开始日期 */
  startDate?: Date;
  /** 日期范围：结束日期 */
  endDate?: Date;
}

/**
 * 导出结果
 */
export interface ExportResult {
  success: boolean;
  filePath?: string;
  content?: string;
  filename?: string;
  error?: string;
}

// ==================== 导出服务 ====================

class ExportServiceImpl {
  /**
   * 导出记忆数据
   */
  async exportMemory(format: ExportFormat = 'markdown'): Promise<ExportResult> {
    try {
      const memoryUri = getCoreFileUri(CORE_FILES.MEMORY);
      const content = await readFile(memoryUri);

      if (!content) {
        return {
          success: false,
          error: '没有记忆数据',
        };
      }

      const dateStr = formatDate(new Date());

      if (format === 'json') {
        const jsonData = {
          type: 'memory',
          exportedAt: new Date().toISOString(),
          content,
        };
        return {
          success: true,
          content: JSON.stringify(jsonData, null, 2),
          filename: `memory_export_${dateStr}.json`,
        };
      }

      // Markdown 格式
      return {
        success: true,
        content: `# 记忆导出\n\n导出时间: ${new Date().toLocaleString()}\n\n---\n\n${content}`,
        filename: `memory_export_${dateStr}.md`,
      };
    } catch (error) {
      console.error('[ExportService] 导出记忆失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      };
    }
  }

  /**
   * 导出人格配置
   */
  async exportPersonality(format: ExportFormat = 'markdown'): Promise<ExportResult> {
    try {
      const files = await this.readAllCoreFiles();
      const dateStr = formatDate(new Date());

      if (format === 'json') {
        const jsonData = {
          type: 'personality',
          version: '1.0',
          exportedAt: new Date().toISOString(),
          files,
        };
        return {
          success: true,
          content: JSON.stringify(jsonData, null, 2),
          filename: `personality_export_${dateStr}.json`,
        };
      }

      // Markdown 格式 - 合并所有文件
      const markdownContent = this.mergePersonalityFilesToMarkdown(files);
      return {
        success: true,
        content: markdownContent,
        filename: `personality_export_${dateStr}.md`,
      };
    } catch (error) {
      console.error('[ExportService] 导出人格失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      };
    }
  }

  /**
   * 导出对话/日志
   */
  async exportConversations(
    format: ExportFormat = 'markdown',
    startDate?: Date,
    endDate?: Date
  ): Promise<ExportResult> {
    try {
      const logs = await listDailyLogs();
      const allLogs: string[] = [];

      for (const logFile of logs) {
        const dateMatch = logFile.match(/(\d{4}-\d{2}-\d{2})\.md/);
        if (!dateMatch) continue;

        const logDate = new Date(dateMatch[1]);

        // 日期过滤
        if (startDate && logDate < startDate) continue;
        if (endDate && logDate > endDate) continue;

        const content = await readDailyLog(logDate);
        if (content) {
          allLogs.push(`## ${dateMatch[1]}\n\n${content}`);
        }
      }

      if (allLogs.length === 0) {
        return {
          success: false,
          error: '没有找到对话日志',
        };
      }

      const dateStr = formatDate(new Date());

      if (format === 'json') {
        const jsonData = {
          type: 'conversations',
          exportedAt: new Date().toISOString(),
          dateRange: {
            start: startDate?.toISOString(),
            end: endDate?.toISOString(),
          },
          logs: allLogs,
        };
        return {
          success: true,
          content: JSON.stringify(jsonData, null, 2),
          filename: `conversations_export_${dateStr}.json`,
        };
      }

      // Markdown 格式
      const markdownContent = `# 对话导出\n\n导出时间: ${new Date().toLocaleString()}\n${startDate ? `\n开始日期: ${formatDate(startDate)}` : ''}${endDate ? `\n结束日期: ${formatDate(endDate)}` : ''}\n\n---\n\n${allLogs.join('\n\n---\n\n')}`;
      return {
        success: true,
        content: markdownContent,
        filename: `conversations_${dateStr}.md`,
      };
    } catch (error) {
      console.error('[ExportService] 导出对话失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      };
    }
  }

  /**
   * 导出所有数据（人格 + 记忆 + 对话）
   */
  async exportAll(format: ExportFormat = 'zip'): Promise<ExportResult> {
    try {
      const dateStr = formatDate(new Date());

      if (format === 'json') {
        const allData = {
          type: 'full_backup',
          version: '1.0',
          exportedAt: new Date().toISOString(),
          personality: await this.readAllCoreFiles(),
          memory: await readFile(getCoreFileUri(CORE_FILES.MEMORY)),
          logs: await this.getAllLogsContent(),
        };
        return {
          success: true,
          content: JSON.stringify(allData, null, 2),
          filename: `full_backup_${dateStr}.json`,
        };
      }

      if (format === 'zip') {
        return await this.exportAsZip();
      }

      // Markdown 格式 - 合并所有内容
      const coreFiles = await this.readAllCoreFiles();
      const memory = await readFile(getCoreFileUri(CORE_FILES.MEMORY));
      const logs = await this.getAllLogsContent();

      const markdownContent = `# 完整导出\n\n导出时间: ${new Date().toLocaleString()}\n\n---\n\n# 人格配置\n\n${this.mergePersonalityFilesToMarkdown(coreFiles)}\n\n---\n\n# 记忆\n\n${memory || '（无）'}\n\n---\n\n# 对话日志\n\n${logs.join('\n\n---\n\n')}`;

      return {
        success: true,
        content: markdownContent,
        filename: `full_export_${dateStr}.md`,
      };
    } catch (error) {
      console.error('[ExportService] 导出全部数据失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      };
    }
  }

  /**
   * 统一的导出接口
   */
  async export(options: ExportOptions): Promise<ExportResult> {
    const { type, format, startDate, endDate, includeMemory, includeDailyLogs } = options;

    switch (type) {
      case 'memory':
        return await this.exportMemory(format);

      case 'personality':
        return await this.exportPersonality(format);

      case 'conversations':
        return await this.exportConversations(format, startDate, endDate);

      case 'all':
        // 如果只需要人格和记忆，不需要对话
        if (!includeDailyLogs) {
          return await this.exportPersonality(format);
        }
        return await this.exportAll(format);

      default:
        return {
          success: false,
          error: `未知的导出类型: ${type}`,
        };
    }
  }

  /**
   * 分享导出的内容
   */
  async shareContent(content: string, title: string): Promise<boolean> {
    try {
      const result = await Share.share({
        message: content,
        title,
      });

      return result.action === Share.sharedAction;
    } catch (error) {
      console.error('[ExportService] 分享失败:', error);
      return false;
    }
  }

  /**
   * 保存内容到临时文件并分享
   */
  async shareAsFile(content: string, filename: string, mimeType?: string): Promise<ExportResult> {
    try {
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;

      // 写入临时文件
      await FileSystem.writeAsStringAsync(fileUri, content, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // 尝试分享
      try {
        const result = await Share.share(
          {
            url: fileUri,
            title: filename,
          },
          {
            dialogTitle: '分享文件',
          }
        );

        return {
          success: true,
          filePath: fileUri,
          filename,
        };
      } catch (shareError) {
        // 即使分享失败，文件已经保存成功
        console.warn('[ExportService] 分享取消或失败:', shareError);
        return {
          success: true,
          filePath: fileUri,
          filename,
        };
      }
    } catch (error) {
      console.error('[ExportService] 保存文件失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      };
    }
  }

  // ==================== 辅助方法 ====================

  /**
   * 读取所有核心人格文件
   */
  private async readAllCoreFiles(): Promise<Record<string, string | null>> {
    const [soul, identity, user, agents, memory] = await Promise.all([
      readFile(getCoreFileUri(CORE_FILES.SOUL)),
      readFile(getCoreFileUri(CORE_FILES.IDENTITY)),
      readFile(getCoreFileUri(CORE_FILES.USER)),
      readFile(getCoreFileUri(CORE_FILES.AGENTS)),
      readFile(getCoreFileUri(CORE_FILES.MEMORY)),
    ]);

    return {
      SOUL: soul,
      IDENTITY: identity,
      USER: user,
      AGENTS: agents,
      MEMORY: memory,
    };
  }

  /**
   * 将人格文件合并为Markdown格式
   */
  private mergePersonalityFilesToMarkdown(files: Record<string, string | null>): string {
    let markdown = '# AI 人格配置\n\n';
    markdown += `导出时间: ${new Date().toLocaleString()}\n\n---\n\n`;

    if (files.SOUL) {
      markdown += `# SOUL.md - 核心价值观\n\n${files.SOUL}\n\n---\n\n`;
    }

    if (files.IDENTITY) {
      markdown += `# IDENTITY.md - 身份信息\n\n${files.IDENTITY}\n\n---\n\n`;
    }

    if (files.USER) {
      markdown += `# USER.md - 用户画像\n\n${files.USER}\n\n---\n\n`;
    }

    if (files.AGENTS) {
      markdown += `# AGENTS.md - 行为规则\n\n${files.AGENTS}\n\n---\n\n`;
    }

    if (files.MEMORY) {
      markdown += `# MEMORY.md - 核心记忆\n\n${files.MEMORY}\n`;
    }

    return markdown;
  }

  /**
   * 获取所有日志内容
   */
  private async getAllLogsContent(): Promise<string[]> {
    const logs = await listDailyLogs();
    const allLogs: string[] = [];

    for (const logFile of logs.slice(0, 30)) {
      // 限制最近30天
      const dateMatch = logFile.match(/(\d{4}-\d{2}-\d{2})\.md/);
      if (!dateMatch) continue;

      const content = await readDailyLog(new Date(dateMatch[1]));
      if (content) {
        allLogs.push(`## ${dateMatch[1]}\n\n${content}`);
      }
    }

    return allLogs;
  }

  /**
   * 导出为ZIP格式
   */
  private async exportAsZip(): Promise<ExportResult> {
    try {
      const workspaceUri = getWorkspaceUri();

      // 创建临时目录用于打包
      const tempDir = `${FileSystem.cacheDirectory}export_${Date.now()}/`;
      const tempDirInfo = await FileSystem.getInfoAsync(tempDir);

      if (tempDirInfo.exists) {
        await FileSystem.deleteAsync(tempDir, { idempotent: true });
      }

      await FileSystem.makeDirectoryAsync(tempDir, { intermediates: true });

      // 复制核心文件
      const coreFiles = ['SOUL.md', 'IDENTITY.md', 'USER.md', 'AGENTS.md', 'MEMORY.md'];
      for (const fileName of coreFiles) {
        const sourceUri = getCoreFileUri(fileName as any);
        const content = await readFile(sourceUri);

        if (content) {
          await FileSystem.writeAsStringAsync(`${tempDir}${fileName}`, content, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        }
      }

      // 复制日志文件
      const memoryDir = `${tempDir}logs/`;
      await FileSystem.makeDirectoryAsync(memoryDir, { intermediates: true });

      const logs = await listDailyLogs();
      for (const logFile of logs.slice(0, 30)) {
        const content = await readDailyLog(new Date(logFile.replace('.md', '')));
        if (content) {
          await FileSystem.writeAsStringAsync(`${memoryDir}${logFile}`, content, {
            encoding: FileSystem.EncodingType.UTF8,
          });
        }
      }

      // 生成ZIP文件名
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const zipFileName = `ai_companion_backup_${timestamp}.zip`;
      const zipDestUri = `${FileSystem.cacheDirectory}${zipFileName}`;

      // 删除已存在的ZIP文件
      const zipInfo = await FileSystem.getInfoAsync(zipDestUri);
      if (zipInfo.exists) {
        await FileSystem.deleteAsync(zipDestUri, { idempotent: true });
      }

      // 创建ZIP
      try {
        const { zip } = await import('react-native-zip-archive');
        await zip(tempDir, zipDestUri);

        // 清理临时目录
        await FileSystem.deleteAsync(tempDir, { idempotent: true });

        return {
          success: true,
          filePath: zipDestUri,
          filename: zipFileName,
        };
      } catch (zipError) {
        console.error('[ExportService] ZIP创建失败:', zipError);
        return {
          success: false,
          error: `ZIP创建失败: ${zipError instanceof Error ? zipError.message : '未知错误'}`,
        };
      }
    } catch (error) {
      console.error('[ExportService] 导出ZIP失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      };
    }
  }
}

// 导出单例
export const ExportService = new ExportServiceImpl();

// ==================== 便捷导出函数 ====================

/**
 * 快速导出记忆为Markdown
 */
export async function exportMemoryAsMarkdown(): Promise<ExportResult> {
  return ExportService.exportMemory('markdown');
}

/**
 * 快速导出记忆为JSON
 */
export async function exportMemoryAsJson(): Promise<ExportResult> {
  return ExportService.exportMemory('json');
}

/**
 * 快速导出人格为Markdown
 */
export async function exportPersonalityAsMarkdown(): Promise<ExportResult> {
  return ExportService.exportPersonality('markdown');
}

/**
 * 快速导出人格为JSON
 */
export async function exportPersonalityAsJson(): Promise<ExportResult> {
  return ExportService.exportPersonality('json');
}

/**
 * 快速导出对话为Markdown
 */
export async function exportConversationsAsMarkdown(
  startDate?: Date,
  endDate?: Date
): Promise<ExportResult> {
  return ExportService.exportConversations('markdown', startDate, endDate);
}

/**
 * 导出全部数据为ZIP
 */
export async function exportAllAsZip(): Promise<ExportResult> {
  return ExportService.exportAll('zip');
}

/**
 * 分享内容
 */
export async function shareExport(result: ExportResult, title: string): Promise<boolean> {
  if (!result.success || !result.content) {
    return false;
  }
  return ExportService.shareContent(result.content, title);
}
