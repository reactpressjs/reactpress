import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { filterByWhitelist } from '../../utils/query-whitelist.util';
import { ArticleService } from '../article/article.service';
import { Search } from './search.entity';

@Injectable()
export class SearchService {
  constructor(
    @InjectRepository(Search)
    private readonly searchRepository: Repository<Search>,
    private readonly articleService: ArticleService
  ) {}

  /**
   * 搜素文章
   * @param type
   */
  async searchArticle(type, keyword) {
    const articles = await this.articleService.search(keyword);
    await this.addRecord(type, keyword);
    return articles;
  }

  async addRecord(type, keyword) {
    const exist = await this.searchRepository.findOne({
      where: { type, keyword },
    });

    if (exist) {
      const count = exist.count;
      const newData = await this.searchRepository.merge(exist, {
        count: count + 1,
      });
      await this.searchRepository.save(newData);
      return newData;
    }

    const newData = await this.searchRepository.create({ type, keyword });
    const d = await this.searchRepository.save(newData);
    return d;
  }

  /**
   * 获取所有搜索记录
   */
  async findAll(queryParams): Promise<[Search[], number]> {
    const query = this.searchRepository.createQueryBuilder('search').orderBy('search.updateAt', 'DESC');

    if (typeof queryParams === 'object') {
      const { page = 1, pageSize = 12 } = queryParams;
      query.skip((+page - 1) * +pageSize);
      query.take(+pageSize);

      const filtered = filterByWhitelist('search', queryParams);
      Object.keys(filtered).forEach((key) => {
        query.andWhere(`search.${key} LIKE :${key}`).setParameter(`${key}`, `%${filtered[key]}%`);
      });
    }

    return query.getManyAndCount();
  }

  /**
   * 删除搜索记录
   * @param id
   */
  async deleteById(id) {
    const data = await this.searchRepository.findOne({ where: { id: id } });
    return this.searchRepository.remove(data);
  }
}
