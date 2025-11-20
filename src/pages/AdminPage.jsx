import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

function AdminPage() {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [nutritionData, setNutritionData] = useState({
    calories: '',
    carbs: '',
    protein: '',
    fat: '',
    notes: ''
  });

  // 실시간 요청 목록 가져오기
  useEffect(() => {
    const q = query(
      collection(db, 'requests'),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requestsList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      }));
      setRequests(requestsList);
    });

    return () => unsubscribe();
  }, []);

  // 요청 선택
  const handleSelectRequest = (request) => {
    setSelectedRequest(request);
    if (request.nutritionData) {
      setNutritionData(request.nutritionData);
    } else {
      setNutritionData({
        calories: '',
        carbs: '',
        protein: '',
        fat: '',
        notes: ''
      });
    }
  };

  // 영양 정보 입력 핸들러
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNutritionData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // 답변 제출
  const handleSubmit = async () => {
    if (!selectedRequest) return;

    try {
      const requestRef = doc(db, 'requests', selectedRequest.id);
      await updateDoc(requestRef, {
        status: 'completed',
        nutritionData: {
          calories: nutritionData.calories || null,
          carbs: nutritionData.carbs || null,
          protein: nutritionData.protein || null,
          fat: nutritionData.fat || null,
          notes: nutritionData.notes || null
        },
        completedAt: new Date()
      });

      alert('영양 분석 결과가 성공적으로 전송되었습니다.');
      setSelectedRequest(null);
      setNutritionData({
        calories: '',
        carbs: '',
        protein: '',
        fat: '',
        notes: ''
      });
    } catch (error) {
      console.error('제출 오류:', error);
      alert('제출 중 오류가 발생했습니다.');
    }
  };

  // 상태별 색상
  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-10 border border-gray-100">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-3">
              DR.DANG 관리자
            </h1>
            <p className="text-lg text-gray-600">
              영양 분석 요청 관리
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-indigo-700">실시간 업데이트</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 요청 목록 */}
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-800">
                  요청 목록
                </h2>
                <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 rounded-full">
                  <span className="text-sm font-semibold text-yellow-800">
                    {requests.filter((r) => r.status === 'pending').length}개 대기
                  </span>
                </div>
              </div>
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                {requests.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <p className="text-gray-500">요청이 없습니다.</p>
                  </div>
                ) : (
                  requests.map((request) => (
                    <div
                      key={request.id}
                      onClick={() => handleSelectRequest(request)}
                      className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                        selectedRequest?.id === request.id
                          ? 'border-indigo-500 bg-indigo-50 shadow-lg scale-[1.02]'
                          : 'border-gray-200 hover:border-indigo-300 hover:shadow-md bg-white'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(
                            request.status
                          )}`}
                        >
                          {request.status === 'pending' ? '⏳ 대기 중' : '✅ 완료'}
                        </span>
                        <span className="text-xs text-gray-500 font-medium">
                          {request.createdAt
                            ? new Date(
                                request.createdAt.seconds * 1000
                              ).toLocaleString('ko-KR', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : 'N/A'}
                        </span>
                      </div>
                      {request.imageUrl && (
                        <div className="relative overflow-hidden rounded-lg">
                          <img
                            src={request.imageUrl}
                            alt="음식 사진"
                            className="w-full h-40 object-cover hover:scale-105 transition-transform duration-300"
                          />
                          {selectedRequest?.id === request.id && (
                            <div className="absolute inset-0 bg-indigo-500/10 flex items-center justify-center">
                              <div className="bg-indigo-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                                선택됨
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 영양 정보 입력 폼 */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                영양 분석 입력
              </h2>
              {selectedRequest ? (
                <div className="space-y-5">
                  {selectedRequest.imageUrl && (
                    <div className="relative overflow-hidden rounded-xl shadow-lg">
                      <img
                        src={selectedRequest.imageUrl}
                        alt="선택된 음식 사진"
                        className="w-full h-56 object-cover"
                      />
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-gray-700">
                        분석 대상
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                        혈당 증감 예상치 (mg/dL)
                      </label>
                      <input
                        type="number"
                        name="calories"
                        value={nutritionData.calories}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="예: +30 또는 -15"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                        탄수화물 (g)
                      </label>
                      <input
                        type="number"
                        name="carbs"
                        value={nutritionData.carbs}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="45"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                        단백질 (g)
                      </label>
                      <input
                        type="number"
                        name="protein"
                        value={nutritionData.protein}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="20"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 bg-pink-500 rounded-full"></span>
                        지방 (g)
                      </label>
                      <input
                        type="number"
                        name="fat"
                        value={nutritionData.fat}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="12"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      음식 섭취 가이드
                    </label>
                    <textarea
                      name="notes"
                      value={nutritionData.notes}
                      onChange={handleInputChange}
                      rows={4}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none"
                      placeholder="음식 섭취 시 주의사항, 권장량, 식사 시간 등을 입력하세요..."
                    />
                  </div>

                  <button
                    onClick={handleSubmit}
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    분석 결과 전송
                  </button>
                </div>
              ) : (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                  <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <p className="text-gray-500 font-medium">왼쪽에서 요청을 선택하여</p>
                  <p className="text-gray-500 font-medium">영양 분석을 입력하세요</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminPage;

