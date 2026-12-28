import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DataService } from '../../services/data.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NewsItem } from '../../models/news.model';

@Component({
  selector: 'app-news-detail',
  standalone: true,
  imports: [CommonModule, TranslateModule, RouterLink],
  templateUrl: './news-detail.component.html',
  styleUrl: './news-detail.component.scss'
})
export class NewsDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dataService = inject(DataService);
  private sanitizer = inject(DomSanitizer);
  public translate = inject(TranslateService);

  article?: NewsItem;

  ngOnInit(): void {
    const routeId = this.route.snapshot.paramMap.get('id');

    if (!routeId) {
      this.router.navigate(['/404'], { skipLocationChange: true });
      return;
    }

    this.dataService.getNews().subscribe(news => {
      this.article = news.find(item =>
        item.id === routeId || item.numeric_id === Number(routeId)
      );

      if (!this.article) {
        this.router.navigate(['/404'], { skipLocationChange: true });
      }
    });
  }

  getContent(field: 'title' | 'text' | 'image_alt'): string {
    if (!this.article) return '';
    const lang = this.translate.currentLang || 'uk';
    return (
      (this.article as any)[`${field}_${lang}`] ||
      (this.article as any)[`${field}_uk`] ||
      (this.article as any)[`${field}_en`] ||
      ''
    );
  }

  getFormattedText(): SafeHtml {
    const raw = this.getContent('text');
    if (!raw) return '';

    const html = this.parseMarkdown(raw);
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  private parseMarkdown(md: string): string {
    // 1. Екрануємо спецсимволи HTML для безпеки
    let text = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const blocks = text.split(/\n{2,}/);

    const parsedBlocks = blocks.map(block => {
      const lines = block.trim().split('\n');
      if (!lines.length) return '';

      // Заголовок ###
      if (lines[0].startsWith('### ')) {
        const heading = this.parseInline(lines[0].replace(/^###\s+/, ''));
        const rest = lines.slice(1).join('\n');
        return rest ? `<h3>${heading}</h3>${this.parseBlockLines(rest.split('\n'))}` : `<h3>${heading}</h3>`;
      }

      return this.parseBlockLines(lines);
    });

    return parsedBlocks.join('');
  }

  private parseBlockLines(lines: string[]): string {
    // Маркований список (- ...)
    if (lines.every(line => line.trim().startsWith('- '))) {
      const isProductList = lines.some(line => /\]\(https?:\/\//.test(line));
      const listClass = isProductList ? ' class="product-links"' : '';
      const items = lines
        .map(line => `<li>${this.parseInline(line.trim().replace(/^-\s+/, ''))}</li>`)
        .join('');
      return `<ul${listClass}>${items}</ul>`;
    }

    // Нумерований список (1. ...)
    if (lines.every(line => /^\d+\.\s+/.test(line.trim()))) {
      const items = lines
        .map(line => `<li>${this.parseInline(line.trim().replace(/^\d+\.\s+/, ''))}</li>`)
        .join('');
      return `<ol>${items}</ol>`;
    }

    // Звичайний абзац (або виноска зі зірочкою)
    const content = lines.map(line => this.parseInline(line)).join('<br>');
    if (lines.length === 1 && lines[0].trim().startsWith('*') && !lines[0].trim().startsWith('**')) {
      return `<p class="article-note">${content}</p>`;
    }
    return `<p>${content}</p>`;
  }

  private parseInline(text: string): string {
    return text
      // Посилання [Назва](https://...)
      .replace(
        /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer" class="article-link">$1 ↗</a>'
      )
      // Жирний текст **...**
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      // Примітка з початковою зірочкою (*Ціни...)
      .replace(/^\*(?![*\s])/, '');
  }

  onCategoryClick(category: string): void {
    if (!category) return;
    this.router.navigate(['/news'], {
      queryParams: { category: category.toUpperCase() }
    });
  }
}