import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CompareBar } from "@/features/properties/components/CompareBar";
import { makeProperty } from "@/test/factories";

const two = [makeProperty({ id: "a", title: "Căn A" }), makeProperty({ id: "b", title: "Căn B" })];

describe("<CompareBar />", () => {
  it("không hiển thị gì khi chưa chọn BĐS", () => {
    const { container } = render(<CompareBar selectedProperties={[]} onRemove={vi.fn()} onClear={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("chọn 1 BĐS: hiện số đã chọn, chưa có nút So sánh ngay", () => {
    render(<CompareBar selectedProperties={[two[0]]} onRemove={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByText("1/3 đã chọn")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /so sánh ngay/i })).toBeNull();
  });

  it("chọn 2 BĐS: link so sánh mang đúng danh sách id", () => {
    render(<CompareBar selectedProperties={two} onRemove={vi.fn()} onClear={vi.fn()} />);
    expect(screen.getByRole("link", { name: /so sánh ngay/i })).toHaveAttribute("href", "/properties/compare?ids=a,b");
  });

  it("bấm bỏ chọn / xoá tất cả gọi đúng callback", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    const onClear = vi.fn();
    render(<CompareBar selectedProperties={two} onRemove={onRemove} onClear={onClear} />);

    await user.click(screen.getAllByRole("button", { name: "Bỏ chọn" })[1]);
    expect(onRemove).toHaveBeenCalledWith("b");

    await user.click(screen.getByRole("button", { name: "Xóa tất cả" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
