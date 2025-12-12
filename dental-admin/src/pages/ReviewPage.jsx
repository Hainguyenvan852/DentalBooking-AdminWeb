import React, { useState, useEffect } from 'react';
import { Star, Search, MessageCircle, AlertTriangle, Trash2, CheckCircle, X, RefreshCw, Filter } from 'lucide-react';

// IMPORT FIREBASE
import { db } from '../firebase';
import { collection, getDocs, updateDoc, doc, deleteField } from 'firebase/firestore';

const ReviewPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // State cho Modal Phản hồi
  const [isReplyOpen, setIsReplyOpen] = useState(false);
  const [currentReview, setCurrentReview] = useState(null);
  const [replyText, setReplyText] = useState('');

  const [filterStar, setFilterStar] = useState(0); // 0 = All

  const appointmentsCollection = collection(db, "appointments");

  // --- 1. TẢI DỮ LIỆU ĐÁNH GIÁ ---
  const fetchReviews = async () => {
    setLoading(true);
    try {
      const data = await getDocs(appointmentsCollection);
      
      const listData = data.docs
        .map(doc => ({ ...doc.data(), id: doc.id }))
        .filter(item => item.rating && item.rating > 0); // Chỉ lấy cái nào đã đánh giá (rating > 0)

      // Sắp xếp mới nhất lên đầu
      listData.sort((a, b) => {
         const timeA = a.createdAt?.seconds || 0;
         const timeB = b.createdAt?.seconds || 0;
         return timeB - timeA;
      });

      setReviews(listData);
    } catch (error) {
      console.error("Lỗi lấy đánh giá:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // --- 2. XỬ LÝ VI PHẠM (ẨN NỘI DUNG) ---
  const handleHideReview = async (id) => {
    if (window.confirm('Bạn muốn ẩn nội dung đánh giá này do vi phạm quy định?')) {
      try {
        await updateDoc(doc(db, "appointments", id), {
          ratedContent: "⚠️ Đánh giá này đã bị ẩn do vi phạm tiêu chuẩn cộng đồng.",
          isHidden: true // Cờ đánh dấu
        });
        alert("Đã xử lý vi phạm!");
        fetchReviews();
      } catch (error) {
        console.error("Lỗi:", error);
        alert("Không thể thực hiện.");
      }
    }
  };

  // --- 3. XÓA ĐÁNH GIÁ (TÍNH NĂNG MỚI) ---
  const handleDeleteReview = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn XÓA VĨNH VIỄN đánh giá này? Hành động này sẽ gỡ bỏ sao và bình luận khỏi lịch hẹn.')) {
      try {
        // Reset lại các trường liên quan đến đánh giá trong bảng appointments
        await updateDoc(doc(db, "appointments", id), {
            rating: 0,              // Reset sao về 0
            ratedContent: "",       // Xóa nội dung
            reply: "",              // Xóa phản hồi
            isHidden: false,        // Bỏ cờ ẩn
            // Hoặc dùng deleteField() nếu muốn xóa hẳn trường đó khỏi DB
            // rating: deleteField(), 
        });
        alert("✅ Đã xóa đánh giá thành công!");
        fetchReviews(); // Tải lại danh sách
      } catch (error) {
        console.error("Lỗi xóa:", error);
        alert("Lỗi khi xóa đánh giá.");
      }
    }
  };

  // --- 4. XỬ LÝ PHẢN HỒI ---
  const openReplyModal = (review) => {
    setCurrentReview(review);
    setReplyText(review.reply || '');
    setIsReplyOpen(true);
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return alert("Vui lòng nhập nội dung phản hồi!");
    
    try {
      await updateDoc(doc(db, "appointments", currentReview.id), {
        reply: replyText,
        replyAt: new Date()
      });
      alert("Đã gửi phản hồi thành công!");
      setIsReplyOpen(false);
      fetchReviews();
    } catch (error) {
      console.error("Lỗi gửi reply:", error);
      alert("Lỗi khi gửi phản hồi.");
    }
  };

  const renderStars = (count) => {
    return [...Array(5)].map((_, i) => (
      <Star key={i} size={16} 
        className={`${i < count ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}`} 
      />
    ));
  };

  const filteredReviews = filterStar === 0 
    ? reviews 
    : reviews.filter(r => r.rating === filterStar);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Quản lý đánh giá</h2>
          <p className="text-slate-500">Xem và phản hồi ý kiến khách hàng.</p>
        </div>
        <button onClick={fetchReviews} className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500">
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Bộ lọc */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 overflow-x-auto">
        <span className="text-sm font-bold text-slate-600 flex items-center gap-2"><Filter size={16}/> Lọc theo:</span>
        <button onClick={() => setFilterStar(0)} 
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${filterStar === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            Tất cả
        </button>
        {[5, 4, 3, 2, 1].map(star => (
            <button key={star} onClick={() => setFilterStar(star)} 
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition flex items-center gap-1 ${filterStar === star ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {star} <Star size={12} className="fill-current"/>
            </button>
        ))}
      </div>

      {/* Danh sách đánh giá */}
      <div className="grid grid-cols-1 gap-4">
        {filteredReviews.map((review) => (
          <div key={review.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all">
            <div className="flex flex-col md:flex-row justify-between gap-4">
                
                {/* Thông tin khách hàng & Rating */}
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="flex">{renderStars(review.rating)}</div>
                        <span className="text-sm font-bold text-slate-700">
                            {review.rating >= 4 ? "Tuyệt vời" : review.rating === 3 ? "Bình thường" : "Tệ"}
                        </span>
                    </div>
                    
                    <p className={`text-slate-800 text-lg mb-3 ${review.isHidden ? 'italic text-red-500 bg-red-50 p-2 rounded' : ''}`}>
                        "{review.ratedContent || 'Khách hàng không để lại lời nhắn.'}"
                    </p>

                    <div className="flex flex-wrap gap-4 text-xs text-slate-500 font-mono">
                        <span>Mã lịch hẹn: {review.id}</span>
                        <span>• Dịch vụ: {review.serviceId || 'N/A'}</span>
                        <span>• Ngày: {review.endAt ? new Date(review.endAt).toLocaleDateString('vi-VN') : '---'}</span>
                    </div>
                </div>

                {/* Actions Buttons */}
                <div className="flex md:flex-col gap-2 shrink-0">
                    <button onClick={() => openReplyModal(review)} 
                        className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 font-medium text-sm flex items-center justify-center gap-2 transition">
                        <MessageCircle size={16}/> {review.reply ? 'Sửa phản hồi' : 'Phản hồi'}
                    </button>
                    {!review.isHidden && (
                        <button onClick={() => handleHideReview(review.id)} 
                            className="px-4 py-2 bg-white border border-slate-200 text-slate-500 rounded-lg hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 font-medium text-sm flex items-center justify-center gap-2 transition">
                            <AlertTriangle size={16}/> Ẩn tin
                        </button>
                    )}
                    {/* NÚT XÓA MỚI THÊM */}
                    <button onClick={() => handleDeleteReview(review.id)} 
                        className="px-4 py-2 bg-white border border-slate-200 text-slate-500 rounded-lg hover:bg-red-50 hover:text-red-600 hover:border-red-200 font-medium text-sm flex items-center justify-center gap-2 transition">
                        <Trash2 size={16}/> Xóa
                    </button>
                </div>
            </div>

            {/* Hiển thị Phản hồi */}
            {review.reply && (
                <div className="mt-4 pt-4 border-t border-slate-100 bg-slate-50/50 -mx-6 -mb-6 p-6 rounded-b-2xl">
                    <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs">A</div>
                        <div>
                            <p className="text-xs font-bold text-blue-600 mb-1">Phản hồi từ Nha khoa</p>
                            <p className="text-slate-700 text-sm">{review.reply}</p>
                        </div>
                    </div>
                </div>
            )}
          </div>
        ))}

        {!loading && filteredReviews.length === 0 && (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
                <Star size={48} className="mx-auto text-slate-300 mb-3"/>
                <p className="text-slate-500">Chưa có đánh giá nào phù hợp.</p>
            </div>
        )}
      </div>

      {/* Modal Phản Hồi */}
      {isReplyOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                    <h3 className="font-bold text-lg text-slate-800">Phản hồi đánh giá</h3>
                    <button onClick={() => setIsReplyOpen(false)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
                </div>
                
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex mb-1">{currentReview && renderStars(currentReview.rating)}</div>
                    <p className="text-slate-600 italic text-sm">"{currentReview?.ratedContent}"</p>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">Nội dung phản hồi:</label>
                    <textarea 
                        className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none h-32 resize-none"
                        placeholder="Cảm ơn quý khách đã tin tưởng sử dụng dịch vụ..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                    ></textarea>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button onClick={() => setIsReplyOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Hủy</button>
                    <button onClick={handleSendReply} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
                        <MessageCircle size={18}/> Gửi phản hồi
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default ReviewPage;