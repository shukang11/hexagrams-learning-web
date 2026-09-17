import { describe, expect, it } from "bun:test";
import { parseFrontmatter } from "./frontmatter";

/**
 * frontmatter 边界守护测试。
 * 覆盖历史弱点：BOM / 纯 CR 行尾 / 嵌套静默拍平 / 引号误删 / `[x]` 误判 / 静默失败。
 */
describe("parseFrontmatter", () => {
  it("基本标量与行内数组", () => {
    const { data, body } = parseFrontmatter("---\nslug: qian\nid: 1\nkeywords: [刚健, 开创]\n---\n正文");
    expect(data.slug).toBe("qian");
    expect(data.id).toBe("1");
    expect(data.keywords).toEqual(["刚健", "开创"]);
    expect(body).toBe("正文");
  });

  it("无 frontmatter 时原样返回 body，不报错", () => {
    const { data, body } = parseFrontmatter("# 标题\n\n正文");
    expect(data).toEqual({});
    expect(body).toBe("# 标题\n\n正文");
  });

  it("值内含冒号不被截断", () => {
    expect(parseFrontmatter("---\nnote: 元亨: 利贞\n---\n").data.note).toBe("元亨: 利贞");
  });

  it("CRLF 行尾正常解析", () => {
    const { data } = parseFrontmatter("---\r\nslug: qian\r\nid: 1\r\n---\r\nbody");
    expect(data.slug).toBe("qian");
    expect(data.id).toBe("1");
  });

  it("纯 CR 行尾正常解析（历史会整段丢弃）", () => {
    const { data } = parseFrontmatter("---\rslug: qian\rid: 1\r---\rbody");
    expect(data.slug).toBe("qian");
    expect(data.id).toBe("1");
  });

  it("BOM 开头正常解析（历史会整段丢弃）", () => {
    const { data, body } = parseFrontmatter("\uFEFF---\nslug: qian\n---\nbody");
    expect(data.slug).toBe("qian");
    expect(body).toBe("body");
  });

  it("嵌套结构报错而非静默拍平", () => {
    expect(() => parseFrontmatter("---\nkind: trigram\nfields:\n  required: [a, b]\n---\n")).toThrow(/不支持嵌套/);
  });

  it("定界符存在但缺失闭合时报错而非静默", () => {
    expect(() => parseFrontmatter("---\nslug: qian\n\n正文无闭合")).toThrow(/解析失败/);
  });

  it("只剥成对引号，保留中文引号与撇号", () => {
    const { data } = parseFrontmatter("---\nname: 乾's note\nother: 说\"明\"\nquoted: \"wrap\"\n---\n");
    expect(data.name).toBe("乾's note");
    expect(data.other).toBe('说"明"');
    expect(data.quoted).toBe("wrap");
  });

  it("空值等价于未写（键不出现）", () => {
    const { data } = parseFrontmatter("---\ncluster:\ndependsOn:\n---\n");
    expect("cluster" in data).toBe(false);
    expect("dependsOn" in data).toBe(false);
  });

  it("行内数组忽略空项", () => {
    expect(parseFrontmatter("---\nk: [a, , b, ]\n---\n").data.k).toEqual(["a", "b"]);
  });

  it("非法字段行报错", () => {
    expect(() => parseFrontmatter("---\n这是一个没有冒号的行\n---\n")).toThrow(/格式非法/);
  });
});
